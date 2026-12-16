/**
 * Recovery copies the app writes before it rewrites the database: one before a
 * schema migration, one before a destructive restore. They used to be reachable
 * only by finding the folder by hand — this module lists them and puts one back.
 *
 * Everything here is plain filesystem work on paths the app owns, so it can be
 * tested without Electron.
 */

import fs from 'node:fs'
import path from 'node:path'
import type { SnapshotInfo, SnapshotKind } from '../shared/backupIPC'

/** Sub-folders of `userData` where the app keeps recovery copies. */
export const SNAPSHOT_DIRS: Record<SnapshotKind, string> = {
  migration: 'pre-migration-backups',
  restore: 'pre-restore-backups'
}

function parseSchemaVersionFromName(fileName: string): number | null {
  const m = /-v(\d+)-/.exec(fileName)
  if (!m) return null
  const n = Number(m[1])
  return Number.isInteger(n) ? n : null
}

/** Newest first. Missing folders are normal (nothing has needed a copy yet). */
export function listSnapshots(userDataDir: string): SnapshotInfo[] {
  const out: SnapshotInfo[] = []
  for (const kind of Object.keys(SNAPSHOT_DIRS) as SnapshotKind[]) {
    const dir = path.join(userDataDir, SNAPSHOT_DIRS[kind])
    let entries: string[]
    try {
      entries = fs.readdirSync(dir)
    } catch {
      continue
    }
    for (const fileName of entries) {
      if (!fileName.endsWith('.db')) continue
      const full = path.join(dir, fileName)
      let stat: fs.Stats
      try {
        stat = fs.statSync(full)
      } catch {
        continue
      }
      if (!stat.isFile()) continue
      out.push({
        kind,
        fileName,
        path: full,
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString(),
        schemaVersion: parseSchemaVersionFromName(fileName)
      })
    }
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/**
 * True only for a path inside one of the snapshot folders. The renderer sends
 * the path back when restoring, so it must not be able to name any file on disk.
 */
export function isManagedSnapshotPath(userDataDir: string, candidate: unknown): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0) return false
  const resolved = path.resolve(candidate)
  return (Object.keys(SNAPSHOT_DIRS) as SnapshotKind[]).some((kind) => {
    const dir = path.resolve(path.join(userDataDir, SNAPSHOT_DIRS[kind]))
    const rel = path.relative(dir, resolved)
    return rel.length > 0 && !rel.startsWith('..') && !path.isAbsolute(rel)
  })
}

/**
 * Puts a recovery copy back in place of the live database.
 *
 * The caller must have closed the database first. The current file is copied to
 * `pre-restore-backups` before anything is overwritten, so restoring a snapshot
 * is itself reversible.
 *
 * The `-wal` and `-shm` sidecars are deleted: they belong to the database being
 * replaced, and a stale write-ahead log next to a different file makes SQLite
 * replay frames that do not match.
 */
export function restoreSnapshotFile(opts: {
  userDataDir: string
  dbPath: string
  snapshotPath: string
  /** Injectable for tests; defaults to `new Date().toISOString()`. */
  now?: Date
}): { safetyPath: string | null } {
  const { userDataDir, dbPath, snapshotPath } = opts
  if (!isManagedSnapshotPath(userDataDir, snapshotPath)) {
    throw new Error('snapshot-not-managed')
  }
  if (!fs.existsSync(snapshotPath)) {
    throw new Error('snapshot-missing')
  }

  let safetyPath: string | null = null
  if (fs.existsSync(dbPath)) {
    const safetyDir = path.join(userDataDir, SNAPSHOT_DIRS.restore)
    fs.mkdirSync(safetyDir, { recursive: true })
    const stamp = (opts.now ?? new Date()).toISOString().replace(/[:.]/g, '-')
    safetyPath = path.join(safetyDir, `subtally-restore-${stamp}.db`)
    fs.copyFileSync(dbPath, safetyPath)
  }

  for (const sidecar of [`${dbPath}-wal`, `${dbPath}-shm`]) {
    try {
      if (fs.existsSync(sidecar)) fs.unlinkSync(sidecar)
    } catch {
      /* a locked sidecar is not fatal: the copy below still wins */
    }
  }

  fs.copyFileSync(snapshotPath, dbPath)
  return { safetyPath }
}

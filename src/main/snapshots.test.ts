import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isManagedSnapshotPath, listSnapshots, restoreSnapshotFile } from './snapshots'

let root: string

function write(file: string, body: string): string {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, body)
  return file
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'subtally-snap-'))
})

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true })
})

describe('listSnapshots', () => {
  it('returns nothing when the app has never written a copy', () => {
    expect(listSnapshots(root)).toEqual([])
  })

  it('lists both kinds with size, time and schema version, newest first', () => {
    const migrationDir = path.join(root, 'pre-migration-backups')
    const restoreDir = path.join(root, 'pre-restore-backups')
    const older = write(path.join(migrationDir, 'subtally-v17-2026-01-01T00-00-00-000Z.db'), 'old')
    const newer = write(path.join(migrationDir, 'subtally-v18-2026-02-01T00-00-00-000Z.db'), 'newer')
    write(path.join(restoreDir, 'subtally-restore-2026-03-01T00-00-00-000Z.db'), 'restore')
    // Anything that is not a database copy must be ignored.
    write(path.join(migrationDir, 'notes.txt'), 'ignore me')
    fs.mkdirSync(path.join(migrationDir, 'a-folder.db'), { recursive: true })

    const list = listSnapshots(root)
    expect(list.map((s) => path.basename(s.path))).not.toContain('notes.txt')
    expect(list.map((s) => path.basename(s.path))).not.toContain('a-folder.db')
    expect(list).toHaveLength(3)

    const byName = new Map(list.map((s) => [path.basename(s.path), s]))
    expect(byName.get(path.basename(older))?.schemaVersion).toBe(17)
    expect(byName.get(path.basename(older))?.kind).toBe('migration')
    expect(byName.get(path.basename(newer))?.sizeBytes).toBe(5)
    expect(byName.get('subtally-restore-2026-03-01T00-00-00-000Z.db')?.kind).toBe('restore')
    expect(byName.get('subtally-restore-2026-03-01T00-00-00-000Z.db')?.schemaVersion).toBeNull()

    // Sorted by modification time, newest first.
    const times = list.map((s) => s.createdAt)
    expect([...times].sort((a, b) => b.localeCompare(a))).toEqual(times)
  })
})

describe('isManagedSnapshotPath', () => {
  it('accepts a file inside either snapshot folder', () => {
    const file = path.join(root, 'pre-restore-backups', 'x.db')
    expect(isManagedSnapshotPath(root, file)).toBe(true)
  })

  it('refuses anything else, including traversal out of the folder', () => {
    expect(isManagedSnapshotPath(root, path.join(root, 'subtally.db'))).toBe(false)
    expect(isManagedSnapshotPath(root, path.join(root, 'pre-restore-backups', '..', 'x.db'))).toBe(
      false
    )
    expect(isManagedSnapshotPath(root, '/etc/passwd')).toBe(false)
    expect(isManagedSnapshotPath(root, root)).toBe(false)
    expect(isManagedSnapshotPath(root, undefined)).toBe(false)
    expect(isManagedSnapshotPath(root, '')).toBe(false)
  })
})

describe('restoreSnapshotFile', () => {
  it('copies the current database aside and installs the snapshot', () => {
    const dbPath = write(path.join(root, 'subtally.db'), 'CURRENT')
    const wal = write(`${dbPath}-wal`, 'STALE WAL')
    const snapshot = write(
      path.join(root, 'pre-migration-backups', 'subtally-v17-2026-01-01T00-00-00-000Z.db'),
      'OLD DATA'
    )

    const { safetyPath } = restoreSnapshotFile({
      userDataDir: root,
      dbPath,
      snapshotPath: snapshot,
      now: new Date('2026-06-01T10:00:00.000Z')
    })

    expect(fs.readFileSync(dbPath, 'utf8')).toBe('OLD DATA')
    // The stale write-ahead log of the replaced file must not survive.
    expect(fs.existsSync(wal)).toBe(false)
    expect(safetyPath).not.toBeNull()
    expect(fs.readFileSync(safetyPath as string, 'utf8')).toBe('CURRENT')
    expect(path.basename(safetyPath as string)).toBe(
      'subtally-restore-2026-06-01T10-00-00-000Z.db'
    )
    // The copy it just took is itself listed, so a wrong restore is reversible.
    expect(listSnapshots(root).some((s) => s.path === safetyPath)).toBe(true)
  })

  it('refuses a path outside the snapshot folders', () => {
    const dbPath = write(path.join(root, 'subtally.db'), 'CURRENT')
    const outsider = write(path.join(root, 'elsewhere.db'), 'OTHER')
    expect(() =>
      restoreSnapshotFile({ userDataDir: root, dbPath, snapshotPath: outsider })
    ).toThrow('snapshot-not-managed')
    expect(fs.readFileSync(dbPath, 'utf8')).toBe('CURRENT')
  })

  it('reports a snapshot that disappeared instead of wiping the database', () => {
    const dbPath = write(path.join(root, 'subtally.db'), 'CURRENT')
    const gone = path.join(root, 'pre-migration-backups', 'subtally-v17-gone.db')
    expect(() => restoreSnapshotFile({ userDataDir: root, dbPath, snapshotPath: gone })).toThrow(
      'snapshot-missing'
    )
    expect(fs.readFileSync(dbPath, 'utf8')).toBe('CURRENT')
  })

  it('restores onto a device that has no database file yet', () => {
    const snapshot = write(
      path.join(root, 'pre-migration-backups', 'subtally-v18-2026-01-01T00-00-00-000Z.db'),
      'OLD DATA'
    )
    const dbPath = path.join(root, 'subtally.db')
    const { safetyPath } = restoreSnapshotFile({ userDataDir: root, dbPath, snapshotPath: snapshot })
    expect(safetyPath).toBeNull()
    expect(fs.readFileSync(dbPath, 'utf8')).toBe('OLD DATA')
  })
})

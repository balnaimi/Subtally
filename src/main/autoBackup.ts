import type Database from 'better-sqlite3'
import { dbGetSetting, dbSetSetting } from './settings'
import { AUTO_BACKUP_ENCRYPT_KEY } from '../shared/settingsKeys'
import fs from 'node:fs'
import path from 'node:path'
import { buildBackupPayloadFromDatabase, serializeBackupPayload } from './backup'
import {
  autoBackupHistoryPrefix,
  autoBackupStampedFilename,
  latestBackupFilename,
  manualBackupStampedFilename,
  resolveDeviceLabelFromDb
} from './deviceLabel'
import {
  isAutoBackupBusy,
  publishAutoBackupStatus,
  refreshAutoBackupStatusFromDb
} from './autoBackupStatus'

export { dbGetSetting, dbSetSetting } from './settings'

export { isAutoBackupBusy, refreshAutoBackupStatusFromDb }

export { AUTO_BACKUP_PREFIX, MANUAL_BACKUP_PREFIX } from './deviceLabel'

export type AutoBackupResult = { ran: boolean; path?: string; error?: string }

export type AutoBackupOptions = {
  /** Injectable clock for tests (epoch ms). */
  now?: number
  /** Fixed filename stamp for tests. */
  fileStamp?: string
  /** Skip writing a timestamped history file (latest only). */
  latestOnly?: boolean
}

const DEBOUNCE_MS = 2_000
const DEFAULT_RETENTION_DAYS = 30

let backupSideEffects = 0
let debounceTimer: ReturnType<typeof setTimeout> | null = null
let pendingDb: Database.Database | null = null
/** Set when data changed and cleared once a snapshot captured it. */
let dirtySinceLastBackup = false

/** @internal tests */
export function markBackupDirtyForTests(): void {
  dirtySinceLastBackup = true
}

/**
 * Drop the scheduled backup and the captured database handle. Must be called
 * when the connection is closed (quit, database reset) so a pending debounce
 * cannot fire against a closed handle.
 */
export function resetAutoBackupScheduler(): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  pendingDb = null
  dirtySinceLastBackup = false
}

export function isMutatingSql(sql: string): boolean {
  const stripped = sql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n\r]*/g, ' ')
    .trim()
    .toUpperCase()
  return /^(INSERT|UPDATE|DELETE|REPLACE)\b/.test(stripped)
}

export function sqlBatchIsMutating(sqls: string[]): boolean {
  return sqls.some(isMutatingSql)
}

export function autoBackupConfigured(database: Database.Database): boolean {
  if (dbGetSetting(database, 'auto_backup_enabled') !== '1') return false
  return Boolean(dbGetSetting(database, 'auto_backup_dir')?.trim())
}

export type AutoBackupSkipReason = 'disabled' | 'no-dir'

/** @deprecated Interval scheduling removed — kept for tests that assert folder readiness. */
export function autoBackupSkipReason(
  database: Database.Database,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- retained in the signature for callers that pass a timestamp
  _now: number = Date.now()
): AutoBackupSkipReason | null {
  if (dbGetSetting(database, 'auto_backup_enabled') !== '1') return 'disabled'
  const dir = dbGetSetting(database, 'auto_backup_dir')?.trim()
  if (!dir) return 'no-dir'
  return null
}

export function autoBackupRetentionDays(database: Database.Database): number {
  const daysStr = dbGetSetting(database, 'auto_backup_days')
  if (daysStr == null || daysStr.trim() === '') return DEFAULT_RETENTION_DAYS
  const parsed = parseInt(daysStr, 10)
  // A stored 0 used to fall back to the default; treat it as "keep 1 day".
  if (!Number.isFinite(parsed)) return DEFAULT_RETENTION_DAYS
  return Math.max(1, Math.min(365, parsed))
}

function fileStampFromNow(now: number): string {
  return new Date(now).toISOString().replace(/[:.]/g, '-').slice(0, 19)
}

function writeJsonAtomic(filePath: string, json: string): void {
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`
  fs.writeFileSync(tmp, json, 'utf8')
  fs.renameSync(tmp, filePath)
}

export function pruneAutoBackupHistory(
  dir: string,
  retentionDays: number,
  deviceLabel: string,
  now: number = Date.now()
): number {
  // Deliberately scoped to this device: several machines may share one backup
  // folder, and each must only prune its own dated files.
  const prefix = autoBackupHistoryPrefix(deviceLabel)
  const cutoff = now - retentionDays * 86400000
  let removed = 0
  for (const name of fs.readdirSync(dir)) {
    if (!name.startsWith(prefix) || !name.endsWith('.json')) continue
    const full = path.join(dir, name)
    try {
      const stat = fs.statSync(full)
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(full)
        removed += 1
      }
    } catch {
      /* skip unreadable entries */
    }
  }
  return removed
}

/** Passphrase for automatic backups, held only while the app is unlocked. */
let sessionPassphrase: string | null = null

export function setAutoBackupPassphrase(passphrase: string | null): void {
  sessionPassphrase = passphrase && passphrase.length > 0 ? passphrase : null
}

export function getAutoBackupPassphrase(): string | null {
  return sessionPassphrase
}

/**
 * The passphrase to encrypt with, or `null` for plaintext.
 *
 * When the user asked for encrypted automatic backups but the app has not been
 * unlocked yet, this returns `undefined`: the caller must then *skip* the backup
 * rather than silently write an unprotected copy of everything.
 */
export function autoBackupPassphrase(
  database: Database.Database
): string | null | undefined {
  if (dbGetSetting(database, AUTO_BACKUP_ENCRYPT_KEY) !== '1') return null
  return sessionPassphrase ?? undefined
}

export function writeAutoBackupSnapshot(
  database: Database.Database,
  opts?: AutoBackupOptions
): { ok: true; path: string; latestPath: string } | { ok: false; error: string } {
  const dir = dbGetSetting(database, 'auto_backup_dir')?.trim()
  if (!dir) return { ok: false, error: 'no-dir' }

  const passphrase = autoBackupPassphrase(database)
  if (passphrase === undefined) return { ok: false, error: 'locked' }

  const now = opts?.now ?? Date.now()
  backupSideEffects += 1
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    const deviceLabel = resolveDeviceLabelFromDb(database)
    const payload = buildBackupPayloadFromDatabase(database, 'full')
    const json = serializeBackupPayload(payload, passphrase)
    const latestPath = path.join(dir, latestBackupFilename(deviceLabel))
    writeJsonAtomic(latestPath, json)

    let stampedPath = latestPath
    if (!opts?.latestOnly) {
      const stamp = opts?.fileStamp ?? fileStampFromNow(now)
      stampedPath = path.join(dir, autoBackupStampedFilename(deviceLabel, stamp))
      fs.writeFileSync(stampedPath, json, 'utf8')
      pruneAutoBackupHistory(dir, autoBackupRetentionDays(database), deviceLabel, now)
    }

    dbSetSetting(database, 'last_auto_backup_at', new Date(now).toISOString())
    return { ok: true, path: stampedPath, latestPath }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { ok: false, error: msg }
  } finally {
    backupSideEffects -= 1
  }
}

export function runChangeTriggeredBackup(
  database: Database.Database,
  opts?: AutoBackupOptions
): AutoBackupResult {
  if (!autoBackupConfigured(database)) {
    refreshAutoBackupStatusFromDb(database)
    return { ran: false }
  }
  const skip = autoBackupSkipReason(database, opts?.now)
  if (skip === 'disabled') {
    refreshAutoBackupStatusFromDb(database)
    return { ran: false }
  }
  if (skip === 'no-dir') {
    refreshAutoBackupStatusFromDb(database)
    return { ran: false, error: 'no-dir' }
  }

  publishAutoBackupStatus('running')
  const result = writeAutoBackupSnapshot(database, opts)
  if (!result.ok) {
    publishAutoBackupStatus('error', result.error)
    return { ran: false, error: result.error }
  }
  dirtySinceLastBackup = false
  publishAutoBackupStatus('ok')
  return { ran: true, path: result.path }
}

/** Debounced backup after UI/database mutations (coalesces rapid edits). */
export function scheduleBackupAfterDataChange(database: Database.Database): void {
  if (backupSideEffects > 0) return
  if (!autoBackupConfigured(database)) {
    refreshAutoBackupStatusFromDb(database)
    return
  }
  dirtySinceLastBackup = true
  publishAutoBackupStatus('pending')
  pendingDb = database
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    const db = pendingDb
    pendingDb = null
    if (db) runChangeTriggeredBackup(db)
  }, DEBOUNCE_MS)
}

/** @internal tests — flush pending debounced backup immediately. */
export function flushScheduledBackupForTests(): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  const db = pendingDb
  pendingDb = null
  if (db) runChangeTriggeredBackup(db)
}

/** Legacy scheduled tick — now runs change-style backup when configured (no day interval). */
export function runAutoBackupIfDue(
  database: Database.Database,
  opts?: AutoBackupOptions
): AutoBackupResult {
  if (!autoBackupConfigured(database)) return { ran: false }
  // The 30-minute tick used to write a full snapshot every time, change or not
  // (~48 files/day/device). Only snapshot when data actually changed.
  if (!dirtySinceLastBackup) return { ran: false }
  const skip = autoBackupSkipReason(database, opts?.now)
  if (skip) {
    if (skip === 'no-dir') return { ran: false, error: 'no-dir' }
    return { ran: false }
  }
  return runChangeTriggeredBackup(database, opts)
}

export function runManualAutoBackup(
  database: Database.Database,
  opts?: AutoBackupOptions
): { ok: true; path: string } | { ok: false; error?: string } {
  const dir = dbGetSetting(database, 'auto_backup_dir')?.trim()
  if (!dir) return { ok: false, error: 'no-dir' }
  // Same rule as the scheduled path: never fall back to plaintext.
  const passphrase = autoBackupPassphrase(database)
  if (passphrase === undefined) return { ok: false, error: 'locked' }
  const now = opts?.now ?? Date.now()
  if (autoBackupConfigured(database)) {
    publishAutoBackupStatus('running')
  }
  backupSideEffects += 1
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    const deviceLabel = resolveDeviceLabelFromDb(database)
    const stamp = opts?.fileStamp ?? fileStampFromNow(now)
    const filePath = path.join(dir, manualBackupStampedFilename(deviceLabel, stamp))
    const payload = buildBackupPayloadFromDatabase(database, 'full')
    const json = serializeBackupPayload(payload, passphrase)
    fs.writeFileSync(filePath, json, 'utf8')
    writeJsonAtomic(path.join(dir, latestBackupFilename(deviceLabel)), json)
    dbSetSetting(database, 'last_auto_backup_at', new Date(now).toISOString())
    if (autoBackupConfigured(database)) {
      publishAutoBackupStatus('ok')
    }
    return { ok: true, path: filePath }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (autoBackupConfigured(database)) {
      publishAutoBackupStatus('error', msg)
    }
    return { ok: false, error: msg }
  } finally {
    backupSideEffects -= 1
  }
}

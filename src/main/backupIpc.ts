/**
 * Backup IPC surface: the dialogs, the file writes and the import handlers.
 *
 * Split out of `backup.ts`, which had grown into export + import + merge + IPC
 * registration in one file; the merge/validation logic stays there because it is
 * what the tests exercise, and this module is the Electron-facing edge.
 */

import { dialog, ipcMain, BrowserWindow } from 'electron'
import fs from 'node:fs'
import type Database from 'better-sqlite3'
import { electronUiStrings } from './uiLocale'
import { resolveDeviceLabelFromDb } from './deviceLabel'
import type {
  ImportApplyStrategy,
  ImportDuplicatePolicy,
  ImportSimilarSubscriptionsPolicy
} from './backup'
import {
  applyBackupImport,
  buildBackupPayloadFromDatabase,
  buildImportPreview,
  parseBackupText,
  serializeBackupPayload,
  type BackupPayload
} from './backup'
import { BackupCryptoError } from './backupCrypto'

/** Normalises an optional passphrase coming over IPC (blank means "none"). */
function cleanPassphrase(value: unknown): string | null {
  if (typeof value !== 'string') return null
  return value.trim().length > 0 ? value : null
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

interface ImportApplyPayload {
  filePath: string
  json?: string
  strategy?: unknown
  onDuplicateId?: unknown
  onSimilarSubscription?: unknown
  passphrase?: unknown
}

function isApplyPayload(raw: unknown): raw is ImportApplyPayload {
  if (!isRecord(raw)) return false
  const hasFile = typeof raw.filePath === 'string' && String(raw.filePath).length > 0
  const hasJson = typeof raw.json === 'string' && String(raw.json).length > 0
  return hasFile || hasJson
}

function readBackupFile(path: string, passphrase?: string | null): BackupPayload {
  return parseBackupText(fs.readFileSync(path, 'utf8'), passphrase).payload
}

export type ImportRequestOptions = {
  strategy: ImportApplyStrategy
  onDuplicateId: ImportDuplicatePolicy
  onSimilarSubscription: ImportSimilarSubscriptionsPolicy
}

export function registerBackupIpc(
  getDb: () => Database.Database | null,
  getWin: () => BrowserWindow | null,
  onDataChanged?: () => void
): void {
  ipcMain.handle('backup:export', async (_evt, rawOpts: unknown) => {
    const database = getDb()
    const w = getWin()
    if (!database) return { ok: false as const, error: 'no-database' }
    if (!w) return { ok: false as const, error: 'no-window' }

    const opts = isRecord(rawOpts) ? rawOpts : {}
    const passphrase = cleanPassphrase(opts.passphrase)
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const deviceLabel = resolveDeviceLabelFromDb(database)
    const suffix = passphrase ? '-encrypted' : ''
    const defaultPath = `subtally-backup-${deviceLabel}${suffix}-${stamp}.json`
    const locale = electronUiStrings(database)
    const { filePath, canceled } = await dialog.showSaveDialog(w, {
      title: locale.backupSaveTitle,
      defaultPath,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (canceled || !filePath) return { ok: false as const, canceled: true }

    const payload = buildBackupPayloadFromDatabase(database, 'full')
    fs.writeFileSync(filePath, serializeBackupPayload(payload, passphrase), 'utf8')
    return { ok: true as const, path: filePath, encrypted: Boolean(passphrase) }
  })

  ipcMain.handle('backup:prepareImport', async (_evt, rawOpts: unknown) => {
    const database = getDb()
    const w = getWin()
    if (!database) return { ok: false as const, error: 'no-database' }
    if (!w) return { ok: false as const, error: 'no-window' }

    const opts = isRecord(rawOpts) ? rawOpts : {}
    const passphrase = cleanPassphrase(opts.passphrase)
    // A retry after a wrong/missing passphrase passes the path back in, so the
    // user is not asked to pick the same file again.
    let filePath =
      typeof opts.filePath === 'string' && opts.filePath.length > 0 ? opts.filePath : null
    if (!filePath) {
      const locale = electronUiStrings(database)
      const { filePaths, canceled } = await dialog.showOpenDialog(w, {
        title: locale.backupOpenTitle,
        properties: ['openFile'],
        filters: [{ name: 'JSON', extensions: ['json'] }]
      })
      if (canceled || !filePaths?.[0]) return { ok: false as const, canceled: true }
      filePath = filePaths[0]
    }

    try {
      const { payload, encrypted } = parseBackupText(fs.readFileSync(filePath, 'utf8'), passphrase)
      const preview = buildImportPreview(database, filePath, payload)
      return { ok: true as const, preview, encrypted }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      const code = e instanceof BackupCryptoError ? e.code : msg
      return { ok: false as const, error: code, filePath }
    }
  })

  ipcMain.handle('backup:applyImport', async (_evt, raw: unknown) => {
    const database = getDb()
    if (!database) return { ok: false as const, error: 'no-database' }
    if (!isApplyPayload(raw)) return { ok: false as const, error: 'invalid-import-options' }

    try {
      let data: BackupPayload
      const passphrase = cleanPassphrase((raw as { passphrase?: unknown }).passphrase)
      if (typeof raw.json === 'string' && raw.json.length > 0) {
        data = parseBackupText(raw.json, passphrase).payload
      } else if (typeof raw.filePath === 'string' && raw.filePath.length > 0) {
        data = readBackupFile(raw.filePath, passphrase)
      } else {
        return { ok: false as const, error: 'missing-backup-source' }
      }
      // The merge engine was implemented and unit-tested but unreachable: the
      // handler always replaced. Honour what the dialog asked for.
      applyBackupImport(database, data, {
        strategy: raw.strategy === 'merge' ? 'merge' : 'replace',
        onDuplicateId: raw.onDuplicateId === 'prefer_import' ? 'prefer_import' : 'keep_local',
        onSimilarSubscription:
          raw.onSimilarSubscription === 'replace_local' ? 'replace_local' : 'keep_both'
      })
      onDataChanged?.()
      return { ok: true as const }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      return { ok: false as const, error: e instanceof BackupCryptoError ? e.code : msg }
    }
  })
}

/**
 * Installs a `window.api` that talks to a real SQLite database, mirroring what
 * `src/preload/index.ts` exposes in the packaged app.
 *
 * Every renderer feature goes through this bridge, so a test that drives the UI
 * with these stubs is exercising the app's real data layer.
 */
import type { TestDb } from './db'
import type { UpdateDownloadProgress } from '../../src/shared/types'

export interface Recording {
  externalUrls: string[]
  notifications: Array<{ title: string; body: string; route?: string }>
  /** When set, the next `backupPrepareImport` returns this payload. */
  importPreview: unknown
  /** Applied on `backupApplyImport`. */
  onApplyImport?: (payload: unknown) => void
  /** Arguments the UI passed to the backup bridge, in call order. */
  backupExportCalls: unknown[]
  backupPrepareCalls: unknown[]
  backupApplyCalls: unknown[]
  restoreSnapshotCalls: string[]
  /** What `backupPrepareImport` should answer; defaults to a canceled dialog. */
  onPrepareImport?: (args: unknown) => unknown
  /** Progress callbacks the renderer registered for update downloads. */
  updateDownloadProgressHandlers: Array<(progress: UpdateDownloadProgress) => void>
}

const toPos = (sql: string): string => sql.replace(/\$(\d+)/g, '?')

export function installApi(db: TestDb, overrides: Partial<Record<string, unknown>> = {}) {
  const recorded: Recording = {
    externalUrls: [],
    notifications: [],
    backupExportCalls: [],
    backupPrepareCalls: [],
    backupApplyCalls: [],
    restoreSnapshotCalls: [],
    updateDownloadProgressHandlers: []
  }
  let currentLanguage: 'ar' | 'en' = 'en'

  const api = {
    // --- core ---------------------------------------------------------------
    getState: async () => ({ settings: { language: currentLanguage }, version: '5.0.0-test' }),
    setLanguage: async (language: 'ar' | 'en') => {
      currentLanguage = language === 'en' ? 'en' : 'ar'
      db.prepare(
        "INSERT INTO settings (key, value) VALUES ('app_language', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
      ).run(currentLanguage)
    },
    writeClipboard: async () => {},
    readClipboard: async () => '',
    checkForUpdates: async () => ({
      currentVersion: '5.0.0-test',
      latestVersion: '5.0.0-test',
      hasUpdate: false,
      name: '',
      url: '',
      canDownload: false,
      sourceUrl: '',
      notes: ''
    }),
    downloadUpdate: async () => ({ ok: false as const, canceled: true }),
    cancelUpdateDownload: async () => ({ ok: true as const, canceled: false }),
    openDownloadedUpdate: async () => ({ ok: false as const, error: 'update-not-downloaded' }),
    showDownloadedUpdate: async () => ({ ok: false as const, error: 'update-not-downloaded' }),
    onUpdateDownloadProgress: (handler: (progress: UpdateDownloadProgress) => void) => {
      recorded.updateDownloadProgressHandlers.push(handler)
      return () => {
        const index = recorded.updateDownloadProgressHandlers.indexOf(handler)
        if (index >= 0) recorded.updateDownloadProgressHandlers.splice(index, 1)
      }
    },

    // --- database -----------------------------------------------------------
    dbSelect: async (sql: string, params: unknown[] = []) => db.prepare(toPos(sql)).all(...params),
    dbExecute: async (sql: string, params: unknown[] = []) => {
      const info = db.prepare(toPos(sql)).run(...params)
      return { changes: info.changes, lastInsertRowid: Number(info.lastInsertRowid) }
    },
    dbExecuteTransaction: async (ops: Array<{ sql: string; params?: unknown[] }>) => {
      const run = db.transaction(() => {
        for (const op of ops) db.prepare(toPos(op.sql)).run(...(op.params ?? []))
      })
      run()
    },

    // --- shell / notifications ---------------------------------------------
    openExternal: async (url: string) => {
      recorded.externalUrls.push(String(url))
    },
    showNotification: async (opts: { title: string; body: string; route?: string }) => {
      recorded.notifications.push(opts)
      return true
    },
    onNavigate: () => () => {},

    // --- backups ------------------------------------------------------------
    backupExport: async (opts?: unknown) => {
      recorded.backupExportCalls.push(opts ?? null)
      return { ok: true as const, path: '/tmp/backup.json' }
    },
    backupPrepareImport: async (opts?: unknown) => {
      recorded.backupPrepareCalls.push(opts ?? null)
      if (recorded.onPrepareImport) return recorded.onPrepareImport(opts)
      return { ok: false as const, canceled: true }
    },
    backupApplyImport: async (payload: unknown) => {
      recorded.backupApplyCalls.push(payload)
      recorded.onApplyImport?.(payload)
      return { ok: true as const }
    },
    saveReportPdf: async () => ({ ok: false as const, canceled: true }),
    openAttachment: async () => ({ ok: true as const }),
    listSnapshots: async () => [],
    restoreSnapshot: async (snapshotPath: string) => {
      recorded.restoreSnapshotCalls.push(snapshotPath)
      return { ok: true as const, safetyPath: null }
    },
    autoBackupRun: async () => ({ ok: true as const, path: '/tmp/backup.json' }),
    chooseAutoBackupDir: async () => ({ ok: false as const, canceled: true }),
    getAutoBackupStatus: async () => ({ phase: 'hidden' as const, updatedAt: '' }),
    refreshAutoBackupStatus: async () => ({ phase: 'hidden' as const, updatedAt: '' }),
    onAutoBackupStatusChanged: () => () => {},

    // --- pin / security -----------------------------------------------------
    pinStatus: async () => ({ enabled: false, hasPin: false }),
    setPin: async () => ({ ok: true as const }),
    clearPin: async () => ({ ok: true as const }),
    verifyPin: async () => true,

    // --- window -------------------------------------------------------------
    resetLocalDatabase: async () => ({ ok: true as const }),
    showWindow: async () => ({ ok: true }),
    onCloseRequested: () => () => {},
    resolveClose: async () => ({ ok: true as const }),

    ...overrides
  }

  ;(globalThis as unknown as { window: { api: unknown } }).window.api = api
  return { api, recorded }
}

/** Convenience: `window.api` typed loosely for assertions in tests. */
export function apiRecorder(recorded: Recording): Recording {
  return recorded
}

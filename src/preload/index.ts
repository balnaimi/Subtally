import { contextBridge, ipcRenderer } from 'electron'
import type {
  BackupExportArgs,
  BackupImportApplyArgs,
  BackupImportPreview,
  BackupPrepareImportArgs,
  SnapshotInfo
} from '../shared/backupIPC'
import type {
  AppState,
  DbExecuteResult,
  DbTransactionOp,
  Language,
  UpdateDownloadFile,
  UpdateDownloadProgress,
  UpdateInfo
} from '../shared/types'

/** Auto-backup phase reported by the main process background service. */
export type AutoBackupPhase = 'hidden' | 'ready' | 'pending' | 'running' | 'ok' | 'error'

export interface AutoBackupStatus {
  phase: AutoBackupPhase
  updatedAt: string
  error?: string
}

export type Result<T> =
  ({ ok: true } & T) | { ok: false; error?: string; canceled?: boolean; filePath?: string }

const api = {
  // --- core bridge surface ------------------------------------------------
  getState: (): Promise<AppState> => ipcRenderer.invoke('app:getState'),
  setLanguage: (language: Language): Promise<void> =>
    ipcRenderer.invoke('settings:setLanguage', language),
  writeClipboard: (text: string): Promise<void> => ipcRenderer.invoke('clipboard:write', text),
  readClipboard: (): Promise<string> => ipcRenderer.invoke('clipboard:readText'),
  checkForUpdates: (): Promise<UpdateInfo> => ipcRenderer.invoke('updates:check'),
  downloadUpdate: (version: string): Promise<Result<UpdateDownloadFile>> =>
    ipcRenderer.invoke('updates:download', version),
  cancelUpdateDownload: (): Promise<Result<{ canceled: boolean }>> =>
    ipcRenderer.invoke('updates:cancelDownload'),
  openDownloadedUpdate: (version: string): Promise<Result<Record<string, never>>> =>
    ipcRenderer.invoke('updates:openDownloaded', version),
  showDownloadedUpdate: (version: string): Promise<Result<Record<string, never>>> =>
    ipcRenderer.invoke('updates:showDownloaded', version),
  onUpdateDownloadProgress: (handler: (progress: UpdateDownloadProgress) => void): (() => void) => {
    const listener = (_evt: Electron.IpcRendererEvent, progress: UpdateDownloadProgress): void =>
      handler(progress)
    ipcRenderer.on('updates:downloadProgress', listener)
    return () => ipcRenderer.removeListener('updates:downloadProgress', listener)
  },

  // --- application surface ----------------------------------------------
  dbSelect: (sql: string, params: unknown[]): Promise<unknown[]> =>
    ipcRenderer.invoke('db:select', sql, params),
  dbExecute: (sql: string, params: unknown[]): Promise<DbExecuteResult> =>
    ipcRenderer.invoke('db:execute', sql, params),
  dbExecuteTransaction: (ops: DbTransactionOp[]): Promise<void> =>
    ipcRenderer.invoke('db:transaction', ops),

  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:openExternal', url),
  showNotification: (opts: {
    title: string
    body: string
    /** Route to open when the notification is clicked. */
    route?: string
  }): Promise<boolean> => ipcRenderer.invoke('notification:show', opts),

  backupExport: (opts?: BackupExportArgs): Promise<Result<{ path: string; encrypted?: boolean }>> =>
    ipcRenderer.invoke('backup:export', opts ?? {}),
  backupPrepareImport: (
    opts?: BackupPrepareImportArgs
  ): Promise<Result<{ preview: BackupImportPreview; encrypted?: boolean }>> =>
    ipcRenderer.invoke('backup:prepareImport', opts ?? {}),
  backupApplyImport: (payload: BackupImportApplyArgs): Promise<Result<unknown>> =>
    ipcRenderer.invoke('backup:applyImport', payload),
  saveReportPdf: (defaultName?: string): Promise<Result<{ path: string }>> =>
    ipcRenderer.invoke('report:savePdf', defaultName),
  openAttachment: (payload: {
    id: number
    fileName: string
    dataBase64: string
  }): Promise<Result<Record<string, never>>> => ipcRenderer.invoke('attachment:open', payload),
  /** Recovery copies the app took before a migration or a restore. */
  listSnapshots: (): Promise<SnapshotInfo[]> => ipcRenderer.invoke('backup:listSnapshots'),
  restoreSnapshot: (snapshotPath: string): Promise<Result<{ safetyPath: string | null }>> =>
    ipcRenderer.invoke('backup:restoreSnapshot', { snapshotPath }),

  pinStatus: (): Promise<{ enabled: boolean; hasPin: boolean }> =>
    ipcRenderer.invoke('security:pinStatus'),
  setPin: (pin: string, currentPin?: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('security:setPin', pin, currentPin),
  clearPin: (currentPin?: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('security:clearPin', currentPin),
  verifyPin: (pin: string): Promise<boolean> => ipcRenderer.invoke('security:verifyPin', pin),

  resetLocalDatabase: (): Promise<Result<unknown>> => ipcRenderer.invoke('app:resetLocalDatabase'),
  /** Writes an environment + database-health report (no account data). */
  exportDiagnostics: (): Promise<Result<{ path: string }>> =>
    ipcRenderer.invoke('app:exportDiagnostics'),
  showWindow: (): Promise<{ ok: boolean }> => ipcRenderer.invoke('app:showWindow'),

  autoBackupRun: (): Promise<Result<{ path: string; skipped?: boolean }>> =>
    ipcRenderer.invoke('backup:autoRun'),
  chooseAutoBackupDir: (): Promise<Result<{ path: string }>> =>
    ipcRenderer.invoke('backup:chooseAutoDir'),
  getAutoBackupStatus: (): Promise<AutoBackupStatus> => ipcRenderer.invoke('backup:getAutoStatus'),
  refreshAutoBackupStatus: (): Promise<AutoBackupStatus> =>
    ipcRenderer.invoke('backup:refreshAutoStatus'),

  onAutoBackupStatusChanged: (handler: (status: AutoBackupStatus) => void): (() => void) => {
    const listener = (_evt: Electron.IpcRendererEvent, status: AutoBackupStatus): void =>
      handler(status)
    ipcRenderer.on('backup:autoStatusChanged', listener)
    return () => ipcRenderer.removeListener('backup:autoStatusChanged', listener)
  },

  onCloseRequested: (handler: () => void): (() => void) => {
    const listener = (): void => handler()
    ipcRenderer.on('app:closeRequested', listener)
    return () => ipcRenderer.removeListener('app:closeRequested', listener)
  },

  /** A desktop notification was clicked: open this route. */
  onNavigate: (handler: (route: string) => void): (() => void) => {
    const listener = (_evt: Electron.IpcRendererEvent, route: string): void => handler(route)
    ipcRenderer.on('app:navigate', listener)
    return () => ipcRenderer.removeListener('app:navigate', listener)
  },
  resolveClose: (payload: {
    action: 'tray' | 'quit'
    remember?: boolean
  }): Promise<Result<unknown>> => ipcRenderer.invoke('app:resolveClose', payload)
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)

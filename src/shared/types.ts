/** Types shared between the main process, the preload bridge and the renderer. */

export type Language = 'ar' | 'en'

/** User theme preference. `system` follows the OS (default). */
export type ThemePreference = 'system' | 'light' | 'dark'

export interface Settings {
  language: Language
}

export interface AppState {
  settings: Settings
  version: string
}

/** Result of a mutating SQL statement. */
export interface DbExecuteResult {
  changes: number
  lastInsertRowid: number
}

/** One statement inside a batched transaction. */
export interface DbTransactionOp {
  sql: string
  params?: unknown[]
}

export interface UpdateInfo {
  currentVersion: string
  /** Latest published release tag, without the leading `v`. */
  latestVersion: string
  hasUpdate: boolean
  /** Release title as published. */
  name: string
  /** Direct download URL of the release artifact. */
  url: string
  /** Release/source page on the GitHub repository. */
  sourceUrl: string
  /** English release notes extracted from the release body. */
  notes: string
  /** True when a matching download with a checksum sidecar is available. */
  canDownload?: boolean
  /** File name of the platform asset selected for this computer. */
  assetName?: string
  /** Asset size in bytes, when the release lists it. */
  assetSize?: number
  /** Set when the update check could not reach the release server. */
  error?: string
}

export interface UpdateDownloadProgress {
  version: string
  phase: 'downloading' | 'verifying'
  fileName: string
  receivedBytes: number
  totalBytes: number | null
}

export interface UpdateDownloadFile {
  version: string
  fileName: string
  path: string
  size: number
}

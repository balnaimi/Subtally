/** Mirrors the backup import preview DTO from the Electron IPC layer. */
export interface BackupImportPreview {
  filePath: string
  exportVersion: number
  exportScope: 'full' | 'without_settings'
  exportedAt: string
  backupAppVersion: string
  deviceLabel: string | null
  counts: {
    db: {
      subscriptions: number
      payment_events: number
      categories: number
      credit_cards: number
      wallet_methods: number
    }
    file: {
      subscriptions: number
      payment_events: number
      categories: number
      credit_cards: number
      wallet_methods: number
    }
  }
  idConflicts: {
    subscriptions: number
    categories: number
    credit_cards: number
    wallet_methods: number
    payment_events: number
  }
  similarSubscriptions: Array<{
    importId: number
    localId: number
    importTitle: string
    localTitle: string
  }>
  similarTruncated: boolean
}

/** How an imported backup is applied. */
export type ImportStrategy = 'replace' | 'merge'
/** What to do when an imported row reuses an id that already exists locally. */
export type ImportDuplicatePolicy = 'keep_local' | 'prefer_import'
/** What to do when an imported row looks like an existing account. */
export type ImportSimilarPolicy = 'keep_both' | 'replace_local'

export interface BackupImportApplyArgs {
  filePath: string
  /** Defaults to `replace` for backwards compatibility. */
  strategy?: ImportStrategy
  onDuplicateId?: ImportDuplicatePolicy
  onSimilarSubscription?: ImportSimilarPolicy
  /** Needed only when the file is passphrase-encrypted. */
  passphrase?: string
}

/** Export options. Omitting the passphrase writes readable JSON. */
export interface BackupExportArgs {
  passphrase?: string
}

/** Import options; a passphrase is requested only when the file needs one. */
export interface BackupPrepareImportArgs {
  passphrase?: string
  /**
   * Skips the file picker and reads this path instead. Used to retry an
   * encrypted file after the passphrase prompt, without re-picking the file.
   */
  filePath?: string
}

/** Why a recovery copy exists: before a schema migration, or before a restore. */
export type SnapshotKind = 'migration' | 'restore'

/** One recovery copy the app wrote; listed in Settings so it can be put back. */
export interface SnapshotInfo {
  kind: SnapshotKind
  fileName: string
  path: string
  sizeBytes: number
  /** ISO timestamp from the file's modification time. */
  createdAt: string
  /** Schema version parsed from the file name, when it carries one. */
  schemaVersion: number | null
}

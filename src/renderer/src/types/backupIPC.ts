// Re-exported from src/shared — the preload bridge and the renderer agree on one
// set of backup IPC DTOs shared between main and renderer.
export type {
  BackupExportArgs,
  BackupImportApplyArgs,
  BackupImportPreview,
  BackupPrepareImportArgs,
  ImportDuplicatePolicy,
  ImportStrategy,
  SnapshotInfo,
  SnapshotKind
} from '../../../shared/backupIPC'

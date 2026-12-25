import { useSyncExternalStore } from 'react'
import type { UpdateDownloadProgress } from '../../../shared/types'

export type UpdateDownloadStatus =
  'idle' | 'starting' | 'downloading' | 'verifying' | 'done' | 'error' | 'cancelled'

export interface UpdateDownloadState {
  status: UpdateDownloadStatus
  version?: string
  fileName?: string
  path?: string
  size?: number
  receivedBytes: number
  totalBytes: number | null
  error?: string
}

const IDLE: UpdateDownloadState = { status: 'idle', receivedBytes: 0, totalBytes: null }

let state: UpdateDownloadState = IDLE
const listeners = new Set<() => void>()
let unsubscribeProgress: (() => void) | null = null

function emit(): void {
  for (const listener of listeners) listener()
}

function setState(next: UpdateDownloadState): void {
  state = next
  emit()
}

export function isUpdateDownloadActive(status: UpdateDownloadStatus): boolean {
  return status === 'starting' || status === 'downloading' || status === 'verifying'
}

export function subscribeUpdateDownload(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getUpdateDownloadState(): UpdateDownloadState {
  return state
}

/** Returns idle for versions other than the current download. */
export function useUpdateDownloadFor(version: string | undefined): UpdateDownloadState {
  const snapshot = useSyncExternalStore(
    subscribeUpdateDownload,
    getUpdateDownloadState,
    getUpdateDownloadState
  )
  return version && snapshot.version === version ? snapshot : IDLE
}

export function updateDownloadPercent(download: UpdateDownloadState): number | null {
  if (!download.totalBytes || download.totalBytes <= 0) return null
  return Math.max(
    0,
    Math.min(100, Math.round((download.receivedBytes / download.totalBytes) * 100))
  )
}

export function updateDownloadErrorKey(error: string | undefined): string {
  switch (error) {
    case 'network':
    case 'download-failed':
      return 'updates.downloadErrorNetwork'
    case 'no-asset':
    case 'release-not-found':
    case 'no-checksum':
    case 'checksum-unavailable':
      return 'updates.downloadErrorUnavailable'
    case 'checksum-invalid':
    case 'checksum-mismatch':
      return 'updates.downloadErrorChecksum'
    case 'storage-failed':
      return 'updates.downloadErrorStorage'
    case 'download-in-progress':
      return 'updates.downloadBusy'
    case 'update-not-downloaded':
    case 'update-missing':
      return 'updates.downloadFileMissing'
    default:
      return 'updates.downloadErrorGeneric'
  }
}

export async function startUpdateDownload(version: string): Promise<void> {
  if (!version || isUpdateDownloadActive(state.status)) return
  unsubscribeProgress?.()
  unsubscribeProgress = window.api.onUpdateDownloadProgress((progress: UpdateDownloadProgress) => {
    if (progress.version !== version || !isUpdateDownloadActive(state.status)) return
    setState({
      ...state,
      status: progress.phase === 'verifying' ? 'verifying' : 'downloading',
      version,
      fileName: progress.fileName,
      receivedBytes: progress.receivedBytes,
      totalBytes: progress.totalBytes
    })
  })
  setState({ status: 'starting', version, receivedBytes: 0, totalBytes: null })
  try {
    const result = await window.api.downloadUpdate(version)
    if (result.ok) {
      setState({
        status: 'done',
        version,
        fileName: result.fileName,
        path: result.path,
        size: result.size,
        receivedBytes: result.size,
        totalBytes: result.size
      })
    } else if (result.canceled) {
      setState({ status: 'cancelled', version, receivedBytes: 0, totalBytes: null })
    } else {
      setState({ ...state, status: 'error', version, error: result.error })
    }
  } catch {
    setState({ ...state, status: 'error', version, error: 'download-failed' })
  } finally {
    unsubscribeProgress?.()
    unsubscribeProgress = null
  }
}

export async function cancelUpdateDownload(): Promise<void> {
  if (!isUpdateDownloadActive(state.status)) return
  try {
    await window.api.cancelUpdateDownload()
  } catch {
    /* the surrounding download call reports errors */
  }
}

async function runDownloadedAction(
  action: (version: string) => Promise<{ ok: boolean; error?: string }>
): Promise<void> {
  if (state.status !== 'done' || !state.version) return
  try {
    const result = await action(state.version)
    if (result.ok) {
      if (state.error) setState({ ...state, error: undefined })
      return
    }
    if (result.error === 'update-missing' || result.error === 'update-not-downloaded') {
      setState({ ...state, status: 'error', error: result.error })
      return
    }
    setState({ ...state, error: result.error ?? 'download-failed' })
  } catch {
    setState({ ...state, error: 'download-failed' })
  }
}

export async function openDownloadedUpdate(): Promise<void> {
  await runDownloadedAction((version) => window.api.openDownloadedUpdate(version))
}

export async function showDownloadedUpdateInFolder(): Promise<void> {
  await runDownloadedAction((version) => window.api.showDownloadedUpdate(version))
}

export function resetUpdateDownload(): void {
  unsubscribeProgress?.()
  unsubscribeProgress = null
  setState(IDLE)
}

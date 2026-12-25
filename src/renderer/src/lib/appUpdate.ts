const DISMISS_KEY = 'subtally_update_dismiss'

/** Background retry delays after a failed check (ms), then capped at the last value. */
export const UPDATE_RETRY_DELAYS_MS = [30_000, 60_000, 2 * 60_000, 5 * 60_000] as const

/** Regular poll interval when checks succeed or after backoff is exhausted. */
export const UPDATE_POLL_MS = 5 * 60 * 1000

export type UpdateCheckStatus = 'idle' | 'checking' | 'current' | 'available' | 'error'

export interface UpdateCheckState {
  status: UpdateCheckStatus
  latest?: string
  downloadUrl?: string
  releaseUrl?: string
  /** A platform asset and checksum sidecar are available for in-app download. */
  canDownload?: boolean
  notes?: string
  error?: string
}

export function isUpdateDismissed(version: string): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === version
  } catch {
    return false
  }
}

export function dismissUpdate(version: string): void {
  try {
    localStorage.setItem(DISMISS_KEY, version)
  } catch {
    /* ignore */
  }
}

function plainReleaseText(line: string): string {
  return line.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1')
}

/** Strip the leading title line and inline markdown; keep sections readable in plain UI. */
export function formatReleaseNotesBody(raw: string): string[] {
  if (!raw) return []
  const lines = raw.split('\n').map((line) => line.trimEnd())
  const withoutTitle = lines[0]?.startsWith('# ') ? lines.slice(1) : lines
  return withoutTitle.map((line) => plainReleaseText(line.trim())).filter((line) => line.length > 0)
}

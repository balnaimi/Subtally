import { useEffect, useState } from 'react'

export type AutoBackupStatusPhase = 'hidden' | 'ready' | 'pending' | 'running' | 'ok' | 'error'

export type AutoBackupStatusSnapshot = {
  phase: AutoBackupStatusPhase
  updatedAt: string
  error?: string
}

export function isAutoBackupStatusBusy(phase: AutoBackupStatusPhase): boolean {
  return phase === 'pending' || phase === 'running'
}

export function useAutoBackupStatus(): AutoBackupStatusSnapshot {
  const [status, setStatus] = useState<AutoBackupStatusSnapshot>({
    phase: 'hidden',
    updatedAt: ''
  })

  useEffect(() => {
    let cancelled = false
    // A rejection used to leave the footer stuck on "hidden" forever, so backup
    // failures were invisible.
    window.api
      .refreshAutoBackupStatus()
      .then((next) => {
        if (!cancelled) setStatus(next)
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setStatus({
            phase: 'error',
            updatedAt: new Date().toISOString(),
            error: e instanceof Error ? e.message : String(e)
          })
        }
      })
    const unsubscribe = window.api.onAutoBackupStatusChanged(setStatus)
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  return status
}

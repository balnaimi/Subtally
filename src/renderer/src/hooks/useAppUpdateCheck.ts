import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { APP_VERSION } from '../version'
import { formatUiError } from '../lib/uiErrors'
import {
  dismissUpdate,
  isUpdateDismissed,
  UPDATE_POLL_MS,
  UPDATE_RETRY_DELAYS_MS,
  type UpdateCheckState
} from '../lib/appUpdate'

/**
 * Polls the GitHub Releases API through the preload bridge. Network failures
 * degrade silently with exponential backoff — the app never blocks on updates.
 */
export function useAppUpdateCheck() {
  const { t } = useTranslation()
  const [state, setState] = useState<UpdateCheckState>({ status: 'idle' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const inFlightRef = useRef(false)
  /** Lets `check` schedule its own retry without referencing itself. */
  const checkRef = useRef<
    ((opts?: { autoPrompt?: boolean; silent?: boolean }) => Promise<void>) | undefined
  >(undefined)
  const retryAttemptRef = useRef(0)
  const retryTimerRef = useRef<number | null>(null)

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current != null) {
      window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
  }, [])

  const scheduleRetry = useCallback(
    (run: () => void) => {
      clearRetryTimer()
      const idx = Math.min(retryAttemptRef.current, UPDATE_RETRY_DELAYS_MS.length - 1)
      const delay = UPDATE_RETRY_DELAYS_MS[idx]
      retryAttemptRef.current += 1
      retryTimerRef.current = window.setTimeout(run, delay)
    },
    [clearRetryTimer]
  )

  const check = useCallback(
    async (opts?: { autoPrompt?: boolean; silent?: boolean }) => {
      if (inFlightRef.current) return
      inFlightRef.current = true
      if (!opts?.silent) {
        setState((s) => ({ ...s, status: 'checking', error: undefined }))
      }
      try {
        const info = await window.api.checkForUpdates()
        if (info.error) {
          if (!opts?.silent) setState({ status: 'error', error: info.error })
          scheduleRetry(() => {
            void checkRef.current?.({ autoPrompt: true, silent: true })
          })
          return
        }

        retryAttemptRef.current = 0
        clearRetryTimer()

        setState({
          status: info.hasUpdate ? 'available' : 'current',
          latest: info.latestVersion,
          downloadUrl: info.url,
          releaseUrl: info.sourceUrl,
          notes: info.notes || t('updates.noNotes')
        })
        if (opts?.autoPrompt && info.hasUpdate && !isUpdateDismissed(info.latestVersion)) {
          setDialogOpen(true)
        }
      } catch (e) {
        if (!opts?.silent) setState({ status: 'error', error: formatUiError(t, e) })
        scheduleRetry(() => {
          void checkRef.current?.({ autoPrompt: true, silent: true })
        })
      } finally {
        inFlightRef.current = false
      }
    },
    [clearRetryTimer, scheduleRetry, t]
  )

  useEffect(() => {
    checkRef.current = check
  }, [check])

  useEffect(() => {
    void check({ autoPrompt: true })
    const pollTimer = window.setInterval(() => {
      retryAttemptRef.current = 0
      void check({ autoPrompt: true, silent: true })
    }, UPDATE_POLL_MS)
    return () => {
      window.clearInterval(pollTimer)
      clearRetryTimer()
    }
  }, [check, clearRetryTimer])

  const dismissDialog = useCallback(() => {
    if (state.latest) dismissUpdate(state.latest)
    setDialogOpen(false)
  }, [state.latest])

  const openDialog = useCallback(() => {
    setDialogOpen(true)
  }, [])

  return {
    state,
    dialogOpen,
    setDialogOpen,
    check,
    dismissDialog,
    openDialog,
    currentVersion: APP_VERSION
  }
}

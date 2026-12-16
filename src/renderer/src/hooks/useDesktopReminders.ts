import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { runDesktopReminders } from '../lib/desktopReminders'

/** Milliseconds until the next local midnight (plus a small safety margin). */
function msUntilNextLocalDay(): number {
  const now = new Date()
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5)
  return Math.max(1000, next.getTime() - now.getTime())
}

/**
 * Runs the reminder digest shortly after the shell loads and again after every
 * local midnight — a session left open used to never see the next day's digest.
 */
export function useDesktopReminders(): void {
  const { t } = useTranslation()
  useEffect(() => {
    let timer: number | null = null
    let cancelled = false

    const schedule = () => {
      timer = window.setTimeout(() => {
        if (cancelled) return
        void runDesktopReminders(t)
        schedule()
      }, msUntilNextLocalDay())
    }

    void runDesktopReminders(t)
    schedule()

    return () => {
      cancelled = true
      if (timer != null) window.clearTimeout(timer)
    }
  }, [t])
}

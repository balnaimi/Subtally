import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useUndo } from '../hooks/useUndo'
import { useUiDir } from '../hooks/useUiDir'
import { formatUiError } from '../lib/uiErrors'

/** How long the offer stays on screen before it is dropped. */
const VISIBLE_MS = 12_000

/**
 * Bottom-of-screen offer to put back whatever the user just deleted or merged.
 *
 * Auto-dismisses: an undo slot that never expires would let a much later click
 * silently undo something the user has long stopped thinking about.
 */
export function UndoToast() {
  const { t } = useTranslation()
  const dir = useUiDir()
  const { entry, undo, dismiss } = useUndo()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = null
    setError(null)
    setBusy(false)
    if (!entry) return
    timerRef.current = window.setTimeout(() => dismiss(), VISIBLE_MS)
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [entry, dismiss])

  if (!entry) return null

  async function run() {
    setBusy(true)
    setError(null)
    try {
      await undo()
    } catch (e) {
      setError(formatUiError(t, e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div dir={dir} role="status" aria-live="polite" className="toast undo-toast">
      <span className="grow fs-14">
        {t(entry.labelKey)}
        {entry.detail ? ` — ${entry.detail}` : ''}
        {error ? <span className="block fs-12 tone-danger">{error}</span> : null}
      </span>
      <span className="row gap-s8 grow-0">
        <button
          type="button"
          className="btn btn-primary min-h-s32 fs-12"
          disabled={busy}
          onClick={() => void run()}
        >
          {busy ? t('common.loading') : t('undo.button')}
        </button>
        <button
          type="button"
          className="btn btn-secondary min-h-s32 fs-12"
          disabled={busy}
          onClick={dismiss}
        >
          {t('common.close')}
        </button>
      </span>
    </div>
  )
}

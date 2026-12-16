import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useUiDir } from '../hooks/useUiDir'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { formatUiError } from '../lib/uiErrors'

export type ConfirmDialogProps = {
  open: boolean
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'default' | 'danger'
  /** May be async: failures are surfaced here instead of vanishing. */
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'default',
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  const { t } = useTranslation()
  const dir = useUiDir()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const confirmRef = useRef<HTMLButtonElement | null>(null)
  const trapRef = useFocusTrap<HTMLDivElement>(open)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  // A fresh confirmation must never inherit the previous attempt's state. Focus
  // handling lives in `useFocusTrap`, which also keeps Tab inside the dialog.
  useEffect(() => {
    if (!open) return
    setBusy(false)
    setError(null)
  }, [open])

  if (!open) return null

  async function run() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
    } catch (e) {
      // Before this, a rejected delete silently closed nothing and said nothing.
      setError(formatUiError(t, e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={busy ? undefined : onCancel}>
      <div
        ref={trapRef}
        tabIndex={-1}
        dir={dir}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'confirm-title' : undefined}
        className="modal max-h-screen full max-w-md stack-s16 scroll-y p-s20"
        onClick={(e) => e.stopPropagation()}
      >
        {title ? (
          <h3 id="confirm-title" className="fs-18 fw-600">
            {title}
          </h3>
        ) : null}
        <p className="pre-wrap fs-14 leading-relaxed">{message}</p>
        {error ? (
          <p className="alert" role="alert">
            {error}
          </p>
        ) : null}
        <div className="row row-wrap gap-s8">
          <button
            ref={confirmRef}
            type="button"
            className={`min-h-s40 fs-14 ${variant === 'danger' ? 'btn btn-danger' : 'btn btn-primary'}`}
            disabled={busy}
            onClick={() => void run()}
          >
            {busy ? t('common.loading') : (confirmLabel ?? t('common.confirm'))}
          </button>
          <button
            type="button"
            className="btn btn-secondary min-h-s40 fs-14"
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel ?? t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  )
}

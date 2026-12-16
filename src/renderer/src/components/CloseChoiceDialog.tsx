import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { useUiDir } from '../hooks/useUiDir'

export type CloseAction = 'tray' | 'quit'

interface CloseChoiceDialogProps {
  open: boolean
  onCancel: () => void
  backupBusy?: boolean
}

export function CloseChoiceDialog({ open, onCancel, backupBusy = false }: CloseChoiceDialogProps) {
  const trapRef = useFocusTrap<HTMLDivElement>(open)
  const { t } = useTranslation()
  const dir = useUiDir()
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)
  const [backupBlockMsg, setBackupBlockMsg] = useState(false)

  useEffect(() => {
    if (!open) {
      setRemember(false)
      setBusy(false)
      setBackupBlockMsg(false)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  async function choose(action: CloseAction) {
    if (action === 'quit' && backupBusy) {
      setBackupBlockMsg(true)
      return
    }
    setBusy(true)
    setBackupBlockMsg(false)
    try {
      const r = await window.api.resolveClose({ action, remember })
      if (!r.ok && r.error === 'backup-in-progress') {
        setBackupBlockMsg(true)
        return
      }
      onCancel()
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onCancel}>
      <div
        dir={dir}
        role="dialog"
      ref={trapRef}
      tabIndex={-1}
        aria-modal="true"
        aria-labelledby="close-choice-title"
        className="modal full max-w-md stack-s16 p-s20 sh-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h2 id="close-choice-title" className="fs-18 fw-600">
            {t('closeChoice.title')}
          </h2>
          <p className="mt-s8 fs-14 leading-relaxed">{t('closeChoice.message')}</p>
          {backupBusy || backupBlockMsg ? (
            <p className="mt-s8 fs-14 fw-500 tone-warning">{t('closeChoice.backupBusy')}</p>
          ) : null}
        </div>

        <label className="row cursor-pointer gap-s10 fs-14">
          <input
            type="checkbox"
            className="sq-s16 r-xs bordered accent-primary"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          {t('closeChoice.remember')}
        </label>

        <div className="col gap-s8">
          <button
            type="button"
            className="btn btn-primary full"
            disabled={busy}
            onClick={() => void choose('tray')}
          >
            {t('closeChoice.background')}
          </button>
          <button
            type="button"
            className="btn btn-secondary full"
            disabled={busy || backupBusy}
            onClick={() => void choose('quit')}
          >
            {t('closeChoice.quit')}
          </button>
          <button type="button" className="btn btn-ghost full" disabled={busy} onClick={onCancel}>
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  )
}

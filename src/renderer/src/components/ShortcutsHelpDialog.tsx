import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

interface ShortcutsHelpDialogProps {
  open: boolean
  onClose: () => void
}

export function ShortcutsHelpDialog({ open, onClose }: ShortcutsHelpDialogProps) {
  const { t } = useTranslation()
  if (!open) return null

  const rows = [
    { keys: t('shortcuts.paletteKeys'), desc: t('shortcuts.palette') },
    { keys: t('shortcuts.newKeys'), desc: t('shortcuts.new') },
    { keys: t('shortcuts.helpKeys'), desc: t('shortcuts.help') },
    { keys: t('shortcuts.guideKeys'), desc: t('shortcuts.guide') },
    { keys: t('shortcuts.escapeKeys'), desc: t('shortcuts.escape') }
  ]

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal full max-w-md p-s20 sh-lg"
        role="dialog"
        aria-modal="true"
        aria-label={t('shortcuts.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="fs-18 fw-600">{t('shortcuts.title')}</h2>
        <p className="mt-s4 fs-14 muted">{t('shortcuts.subtitle')}</p>
        <dl className="mt-s16 stack-s12">
          {rows.map((r) => (
            <div key={r.keys} className="row row-start row-between gap-s16">
              <dt className="grow-0 r-sm bordered bg-surface-2 px-s8 py-s4 mono fs-12">{r.keys}</dt>
              <dd className="fs-14">{r.desc}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-s20 row gap-s8">
          <Link to="/guide" className="btn btn-secondary grow no-underline" onClick={onClose}>
            {t('guide.open')}
          </Link>
          <button type="button" className="btn btn-primary grow" onClick={onClose}>
            {t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  )
}

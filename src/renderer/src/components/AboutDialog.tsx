import { useTranslation } from 'react-i18next'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { useAppVersion } from '../hooks/useAppVersion'
import { SUBTALLY_MARK_SRC } from '../lib/publicAssets'

const REPO_URL = 'https://github.com/balnaimi/Subtally'

interface AboutDialogProps {
  open: boolean
  onClose: () => void
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const trapRef = useFocusTrap<HTMLDivElement>(open)
  const appVersion = useAppVersion()
  const { t } = useTranslation()

  if (!open) return null

  const paragraphs = [
    t('about.storyOrigin'),
    t('about.storyPurpose'),
    t('about.storyShare'),
    t('about.storyFree')
  ]

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal full max-w-md p-s20 sh-lg"
        role="dialog"
        ref={trapRef}
        tabIndex={-1}
        aria-modal="true"
        aria-labelledby="about-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row gap-s12">
          <img
            src={SUBTALLY_MARK_SRC}
            alt=""
            width={48}
            height={48}
            className="sq-s48 grow-0 r-lg ring-primary"
            decoding="async"
          />
          <h2 id="about-dialog-title" className="fs-18 fw-600">
            {t('about.title')}
          </h2>
        </div>

        <div className="mt-s16 stack-s12">
          {paragraphs.map((text) => (
            <p key={text} className="fs-14 leading-relaxed">
              {text}
            </p>
          ))}
        </div>

        <p className="mt-s16 fs-12 muted">{t('about.versionLine', { version: appVersion })}</p>
        <p className="mt-s4 fs-12 muted">{t('about.licenseLine')}</p>

        <div className="mt-s20 row gap-s8 row-wrap">
          <button
            type="button"
            className="btn btn-secondary grow"
            onClick={() => void window.api.openExternal(REPO_URL)}
          >
            {t('about.viewSource')}
          </button>
          <button type="button" className="btn btn-primary grow" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  )
}

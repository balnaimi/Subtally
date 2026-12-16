import { useTranslation } from 'react-i18next'
import { Icon } from '../icons'

interface Props {
  /** Latest published version (without the leading `v`). */
  latest: string
  /** Direct download URL of the release artifact. */
  downloadUrl: string
  /** Release/source page on the GitHub repository. */
  sourceUrl: string
  onDismiss: () => void
}

/** Update notice with direct-download and source links. */
export default function UpdateNotice({ latest, downloadUrl, sourceUrl, onDismiss }: Props) {
  const { t } = useTranslation()

  return (
    <div className="update-notice">
      <div className="update-notice-head">
        <span className="update-notice-title">
          <Icon name="download" size={14} />
          {t('update.available')}
        </span>
        <button
          type="button"
          className="icon-btn"
          onClick={onDismiss}
          title={t('common.close')}
          aria-label={t('common.close')}
        >
          <Icon name="close" size={14} />
        </button>
      </div>
      <div className="update-notice-version">v{latest}</div>
      <div className="update-notice-actions">
        <button
          className="update-notice-download"
          onClick={() => window.api.openExternal(downloadUrl || sourceUrl)}
        >
          <Icon name="download" size={14} />
          {t('update.download')}
        </button>
        {sourceUrl && (
          <button
            className="update-notice-source"
            onClick={() => window.api.openExternal(sourceUrl)}
          >
            {t('update.source')}
          </button>
        )}
      </div>
    </div>
  )
}

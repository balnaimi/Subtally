import { useTranslation } from 'react-i18next'
import { Icon } from '../icons'
import {
  cancelUpdateDownload,
  isUpdateDownloadActive,
  openDownloadedUpdate,
  showDownloadedUpdateInFolder,
  startUpdateDownload,
  useUpdateDownloadFor
} from '../lib/updateDownload'
import { UpdateDownloadStatus } from './UpdateDownloadStatus'

interface Props {
  /** Latest published version (without the leading `v`). */
  latest: string
  /** Direct download URL of the release artifact. */
  downloadUrl: string
  /** Release/source page on the GitHub repository. */
  sourceUrl: string
  /** Whether the release has a matching asset and checksum for this computer. */
  canDownload?: boolean
  onDismiss: () => void
}

/** Update notice with in-app download and source links. */
export default function UpdateNotice({
  latest,
  downloadUrl,
  sourceUrl,
  canDownload = false,
  onDismiss
}: Props) {
  const { t } = useTranslation()
  const download = useUpdateDownloadFor(latest)
  const downloading = isUpdateDownloadActive(download.status)

  function openExternal(): void {
    void window.api.openExternal(downloadUrl || sourceUrl)
  }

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
      {download.status !== 'idle' ? (
        <div className="full">
          <UpdateDownloadStatus version={latest} />
        </div>
      ) : null}
      <div className="update-notice-actions">
        {downloading ? (
          <button
            type="button"
            className="update-notice-source"
            onClick={() => void cancelUpdateDownload()}
          >
            {t('updates.cancelDownload')}
          </button>
        ) : download.status === 'done' ? (
          <>
            <button
              type="button"
              className="update-notice-source"
              onClick={() => void showDownloadedUpdateInFolder()}
            >
              {t('updates.showInFolder')}
            </button>
            <button
              type="button"
              className="update-notice-download"
              onClick={() => void openDownloadedUpdate()}
            >
              <Icon name="download" size={14} />
              {t('updates.openUpdate')}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="update-notice-download"
              onClick={() => (canDownload ? void startUpdateDownload(latest) : openExternal())}
            >
              <Icon name="download" size={14} />
              {canDownload
                ? download.status === 'error'
                  ? t('updates.tryAgain')
                  : t('updates.download')
                : t('updates.openDownloadPage')}
            </button>
            {sourceUrl && (
              <button
                type="button"
                className="update-notice-source"
                onClick={() => void window.api.openExternal(sourceUrl)}
              >
                {t('update.source')}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { formatNumber, toFormatLocale } from '../lib/format'
import {
  updateDownloadErrorKey,
  updateDownloadPercent,
  useUpdateDownloadFor
} from '../lib/updateDownload'

/** Progress, verification result and completion details for one update. */
export function UpdateDownloadStatus({ version }: { version: string }) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const download = useUpdateDownloadFor(version)

  if (download.status === 'idle') return null
  if (download.status === 'starting') {
    return <p className="fs-12 muted">{t('updates.downloadStarting')}</p>
  }

  if (download.status === 'downloading' || download.status === 'verifying') {
    const percent = updateDownloadPercent(download)
    const size = (bytes: number): string => {
      if (bytes >= 1024 * 1024) {
        return `${formatNumber(bytes / (1024 * 1024), locale, {
          maximumFractionDigits: 1
        })} ${t('updates.unitMb')}`
      }
      return `${formatNumber(Math.max(1, Math.round(bytes / 1024)), locale)} ${t('updates.unitKb')}`
    }
    const detail =
      download.totalBytes != null
        ? `${size(download.receivedBytes)} / ${size(download.totalBytes)}`
        : size(download.receivedBytes)

    return (
      <div className="stack-s4">
        <div className="row row-between gap-s8 fs-12">
          <span>
            {download.status === 'verifying'
              ? t('updates.downloadVerifying')
              : percent != null
                ? t('updates.downloadProgress', { percent })
                : t('updates.downloading')}
          </span>
          <span className="muted" dir="ltr">
            {detail}
          </span>
        </div>
        <div
          className="due-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent ?? undefined}
          aria-label={t('updates.downloading')}
        >
          <div
            className="due-bar-fill safe"
            style={{ width: `${download.status === 'verifying' ? 100 : (percent ?? 0)}%` }}
          />
        </div>
      </div>
    )
  }

  if (download.status === 'done') {
    return (
      <div className="stack-s2">
        <p className="fs-13 fw-600 tone-success">{t('updates.downloadComplete')}</p>
        {download.path ? (
          <p className="fs-12 muted break-all" dir="ltr">
            {download.path}
          </p>
        ) : null}
        {download.error ? (
          <p className="fs-12 tone-danger">{t(updateDownloadErrorKey(download.error))}</p>
        ) : null}
      </div>
    )
  }

  if (download.status === 'error') {
    return <p className="fs-13 tone-danger">{t(updateDownloadErrorKey(download.error))}</p>
  }

  return <p className="fs-12 muted">{t('updates.downloadCanceled')}</p>
}

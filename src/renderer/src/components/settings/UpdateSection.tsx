import { useTranslation } from 'react-i18next'
import { formatUiError } from '../../lib/uiErrors'
import { useAppVersion } from '../../hooks/useAppVersion'
import type { UpdateInfo } from '../../../../shared/types'
import {
  cancelUpdateDownload,
  isUpdateDownloadActive,
  openDownloadedUpdate,
  showDownloadedUpdateInFolder,
  startUpdateDownload,
  useUpdateDownloadFor
} from '../../lib/updateDownload'
import { UpdateDownloadStatus } from '../UpdateDownloadStatus'

export type UpdateSectionProps = {
  updateMsg: string | null
  setUpdateMsg: (value: string | null) => void
  updateBusy: boolean
  setUpdateBusy: (busy: boolean) => void
  updateInfo: UpdateInfo | null
  setUpdateInfo: (value: UpdateInfo | null) => void
}

export function UpdateSection({
  updateMsg,
  setUpdateMsg,
  updateBusy,
  setUpdateBusy,
  updateInfo,
  setUpdateInfo
}: UpdateSectionProps) {
  const { t } = useTranslation()
  const appVersion = useAppVersion()
  const updateAvailable = updateInfo?.hasUpdate ? updateInfo : null
  const download = useUpdateDownloadFor(updateAvailable?.latestVersion)
  const downloading = isUpdateDownloadActive(download.status)

  async function checkUpdates() {
    setUpdateMsg(null)
    setUpdateInfo(null)
    setUpdateBusy(true)
    try {
      const info = await window.api.checkForUpdates()
      if (info.error) {
        setUpdateMsg(`${t('settings.updateError')} — ${formatUiError(t, info.error)}`)
      } else if (info.hasUpdate) {
        setUpdateMsg(
          t('settings.updateAvailable', { latest: info.latestVersion, current: appVersion })
        )
        setUpdateInfo(info)
      } else {
        setUpdateInfo(null)
        setUpdateMsg(t('settings.updateCurrent', { version: appVersion }))
      }
    } finally {
      setUpdateBusy(false)
    }
  }

  return (
    <div className="stack-s4">
      <p className="muted fs-14">
        {t('settings.version')}: <span className="">{appVersion}</span>
      </p>
      <button
        type="button"
        className="btn btn-secondary fs-14"
        disabled={updateBusy}
        onClick={() => void checkUpdates()}
      >
        {t('settings.checkUpdates')}
      </button>
      {updateMsg ? <p className="fs-14">{updateMsg}</p> : null}
      {updateAvailable ? (
        <div className="stack-s4">
          {download.status !== 'idle' ? (
            <UpdateDownloadStatus version={updateAvailable.latestVersion} />
          ) : null}
          <div className="row row-wrap gap-s8">
            {downloading ? (
              <button
                type="button"
                className="btn btn-secondary fs-14"
                onClick={() => void cancelUpdateDownload()}
              >
                {t('updates.cancelDownload')}
              </button>
            ) : download.status === 'done' ? (
              <>
                <button
                  type="button"
                  className="btn btn-secondary fs-14"
                  onClick={() => void showDownloadedUpdateInFolder()}
                >
                  {t('updates.showInFolder')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary fs-14"
                  onClick={() => void openDownloadedUpdate()}
                >
                  {t('updates.openUpdate')}
                </button>
              </>
            ) : (
              <>
                {(download.status === 'error' || download.status === 'cancelled') &&
                (updateAvailable.url || updateAvailable.sourceUrl) ? (
                  <button
                    type="button"
                    className="btn btn-secondary fs-14"
                    onClick={() =>
                      void window.api.openExternal(updateAvailable.url || updateAvailable.sourceUrl)
                    }
                  >
                    {t('updates.openDownloadPage')}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-primary fs-14"
                  disabled={!updateAvailable.canDownload && !updateAvailable.url}
                  onClick={() =>
                    void (updateAvailable.canDownload
                      ? startUpdateDownload(updateAvailable.latestVersion)
                      : window.api.openExternal(updateAvailable.url || updateAvailable.sourceUrl))
                  }
                >
                  {updateAvailable.canDownload
                    ? download.status === 'error'
                      ? t('updates.tryAgain')
                      : t('updates.download')
                    : t('updates.openDownloadPage')}
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
      <p className="fs-12 leading-relaxed muted">{t('settings.desktopOnly')}</p>
    </div>
  )
}

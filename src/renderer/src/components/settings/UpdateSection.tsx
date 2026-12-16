import { useTranslation } from 'react-i18next'
import { formatUiError } from '../../lib/uiErrors'
import { useAppVersion } from '../../hooks/useAppVersion'

export type UpdateSectionProps = {
  updateMsg: string | null
  setUpdateMsg: (value: string | null) => void
  updateBusy: boolean
  setUpdateBusy: (busy: boolean) => void
  updateDownloadUrl: string | null
  setUpdateDownloadUrl: (value: string | null) => void
}

export function UpdateSection({
  updateMsg,
  setUpdateMsg,
  updateBusy,
  setUpdateBusy,
  updateDownloadUrl,
  setUpdateDownloadUrl
}: UpdateSectionProps) {
  const { t } = useTranslation()
  const appVersion = useAppVersion()

  async function checkUpdates() {
    setUpdateMsg(null)
    setUpdateDownloadUrl(null)
    setUpdateBusy(true)
    try {
      const info = await window.api.checkForUpdates()
      if (info.error) {
        setUpdateMsg(`${t('settings.updateError')} — ${formatUiError(t, info.error)}`)
      } else if (info.hasUpdate) {
        setUpdateMsg(
          t('settings.updateAvailable', { latest: info.latestVersion, current: appVersion })
        )
        setUpdateDownloadUrl(info.url)
      } else {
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
      {updateDownloadUrl ? (
        <button
          type="button"
          className="btn btn-primary fs-14"
          onClick={() => void window.api.openExternal(updateDownloadUrl)}
        >
          {t('updates.download')}
        </button>
      ) : null}
      <p className="fs-12 leading-relaxed muted">{t('settings.desktopOnly')}</p>
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { formatReleaseNotesBody } from '../lib/appUpdate'
import type { UpdateCheckState } from '../lib/appUpdate'
import { formatUiError } from '../lib/uiErrors'
import {
  cancelUpdateDownload,
  isUpdateDownloadActive,
  openDownloadedUpdate,
  showDownloadedUpdateInFolder,
  startUpdateDownload,
  useUpdateDownloadFor
} from '../lib/updateDownload'
import { UpdateDownloadStatus } from './UpdateDownloadStatus'

interface UpdateDialogProps {
  open: boolean
  state: UpdateCheckState
  currentVersion: string
  onClose: () => void
  onDismiss?: () => void
}

export function UpdateDialog({
  open,
  state,
  currentVersion,
  onClose,
  onDismiss
}: UpdateDialogProps) {
  const trapRef = useFocusTrap<HTMLDivElement>(open)
  const { t, i18n } = useTranslation()
  const download = useUpdateDownloadFor(state.latest)

  if (!open) return null

  const lines = state.notes ? formatReleaseNotesBody(state.notes) : []
  const hasUpdate = state.status === 'available' && state.latest
  const hasError = state.status === 'error'
  const downloading = hasUpdate && isUpdateDownloadActive(download.status)

  async function openDownload() {
    const url = state.downloadUrl ?? state.releaseUrl
    if (url) await window.api.openExternal(url)
  }

  return (
    <div
      className="fixed inset-0 z-80 row row-center-x bg-black/45 p-s16"
      role="dialog"
      ref={trapRef}
      tabIndex={-1}
      aria-modal="true"
      aria-labelledby="update-dialog-title"
      onClick={onClose}
    >
      <div
        className="modal max-h-modal full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bordered-b bordered px-s20 py-s16">
          <h2 id="update-dialog-title" className="fs-18 fw-600">
            {hasError
              ? t('updates.dialogErrorTitle')
              : hasUpdate
                ? t('updates.dialogTitle', { version: state.latest })
                : t('updates.dialogCurrentTitle', { version: currentVersion })}
          </h2>
          {hasError ? (
            <p className="mt-s4 fs-14 muted">
              {t('updates.dialogErrorBody')}
              {state.error ? ` — ${formatUiError(t, state.error)}` : ''}
            </p>
          ) : hasUpdate ? (
            <p className="mt-s4 fs-14 muted">
              {t('updates.dialogSubtitle', { current: currentVersion, latest: state.latest })}
            </p>
          ) : (
            <p className="mt-s4 fs-14 muted">{t('updates.dialogCurrentBody')}</p>
          )}
        </div>

        {hasUpdate && lines.length > 0 ? (
          <div className="max-h-s208 scroll-y px-s20 py-s16">
            <p className="mb-s8 fs-12 fw-500 upper tracking-wide muted">{t('updates.whatsNew')}</p>
            {i18n.language.startsWith('ar') ? (
              <p className="mb-s8 fs-12 soft">{t('updates.notesEnglishOnly')}</p>
            ) : null}
            <ul className="stack-s6 fs-14" dir="ltr">
              {lines.map((line) => {
                if (line.startsWith('### ')) {
                  return (
                    <li key={line} className="pt-s8 fw-600">
                      {line.replace(/^###\s+/, '')}
                    </li>
                  )
                }
                if (line.startsWith('- ')) {
                  return (
                    <li key={line} className="ms-s12 list-disc">
                      {line.replace(/^-\s+/, '')}
                    </li>
                  )
                }
                return (
                  <li key={line} className="muted">
                    {line}
                  </li>
                )
              })}
            </ul>
          </div>
        ) : null}

        <div className="stack-s8 bordered-t bordered px-s20 py-s16">
          {hasUpdate && state.latest ? <UpdateDownloadStatus version={state.latest} /> : null}
          <div className="row row-wrap row-end-x gap-s8">
            {hasUpdate ? (
              downloading ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void cancelUpdateDownload()}
                >
                  {t('updates.cancelDownload')}
                </button>
              ) : download.status === 'done' ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void showDownloadedUpdateInFolder()}
                  >
                    {t('updates.showInFolder')}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={onClose}>
                    {t('common.close')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void openDownloadedUpdate()}
                  >
                    {t('updates.openUpdate')}
                  </button>
                </>
              ) : download.status === 'error' || download.status === 'cancelled' ? (
                <>
                  {onDismiss ? (
                    <button type="button" className="btn btn-secondary" onClick={onDismiss}>
                      {t('updates.remindLater')}
                    </button>
                  ) : null}
                  {(state.downloadUrl || state.releaseUrl) && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void openDownload()}
                    >
                      {t('updates.openDownloadPage')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void startUpdateDownload(state.latest!)}
                  >
                    {download.status === 'error' ? t('updates.tryAgain') : t('updates.download')}
                  </button>
                </>
              ) : (
                <>
                  {onDismiss ? (
                    <button type="button" className="btn btn-secondary" onClick={onDismiss}>
                      {t('updates.remindLater')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      void (state.canDownload ? startUpdateDownload(state.latest!) : openDownload())
                    }
                  >
                    {state.canDownload ? t('updates.download') : t('updates.openDownloadPage')}
                  </button>
                </>
              )
            ) : (
              <button type="button" className="btn btn-primary" onClick={onClose}>
                {hasError ? t('common.close') : t('common.ok')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

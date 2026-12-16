import { useTranslation } from 'react-i18next'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { formatReleaseNotesBody } from '../lib/appUpdate'
import type { UpdateCheckState } from '../lib/appUpdate'
import { formatUiError } from '../lib/uiErrors'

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

  if (!open) return null

  const lines = state.notes ? formatReleaseNotesBody(state.notes) : []
  const hasUpdate = state.status === 'available' && state.latest
  const hasError = state.status === 'error'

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
            <ul className="stack-s6 fs-14">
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

        <div className="row row-wrap row-end-x gap-s8 bordered-t bordered px-s20 py-s16">
          {hasUpdate ? (
            <>
              {onDismiss ? (
                <button type="button" className="btn btn-secondary" onClick={onDismiss}>
                  {t('updates.remindLater')}
                </button>
              ) : null}
              <button type="button" className="btn btn-primary" onClick={() => void openDownload()}>
                {t('updates.download')}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onClose}>
              {hasError ? t('common.close') : t('common.ok')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

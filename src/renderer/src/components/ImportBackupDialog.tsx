import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { BackupImportPreview, ImportDuplicatePolicy, ImportStrategy } from '../types/backupIPC'
import { useUiDir } from '../hooks/useUiDir'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { formatDate, toFormatLocale } from '../lib/format'

type Props = {
  open: boolean
  preview: BackupImportPreview | null
  applying: boolean
  onClose: () => void
  onConfirm: (filePath: string, options: ImportOptions) => void
}

export interface ImportOptions {
  strategy: ImportStrategy
  onDuplicateId: ImportDuplicatePolicy
}

export function ImportBackupDialog({ open, preview, applying, onClose, onConfirm }: Props) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const dir = useUiDir()
  const [strategy, setStrategy] = useState<ImportStrategy>('replace')
  const [onDuplicateId, setOnDuplicateId] = useState<ImportDuplicatePolicy>('keep_local')
  const trapRef = useFocusTrap<HTMLDivElement>(open && preview !== null)

  if (!open || !preview) return null

  const conflicts = preview.idConflicts.subscriptions + preview.idConflicts.payment_events
  const similar = preview.similarSubscriptions.length

  const counts = preview.counts.file
  const parts = [
    t('backup.fileSubs', { count: counts.subscriptions }),
    t('backup.filePays', { count: counts.payment_events }),
    t('backup.fileCats', { count: counts.categories }),
    t('backup.fileCards', { count: counts.credit_cards }),
    t('backup.fileWallets', { count: counts.wallet_methods })
  ].join(t('common.listSeparator'))

  return (
    <div className="modal-backdrop">
      <div
        ref={trapRef}
        tabIndex={-1}
        dir={dir}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-dialog-title"
        className="modal max-h-screen full max-w-lg stack-s16 scroll-y p-s20"
      >
        <h3 id="import-dialog-title" className="fs-18 fw-600">
          {t('backup.restoreConfirmTitle')}
        </h3>

        <p className="fs-14 leading-relaxed">{t('backup.restoreConfirmBody')}</p>

        <p className="fs-12 muted">
          <span dir="ltr" className="mono break-all">
            {preview.filePath}
          </span>
        </p>

        <ul className="list-disc stack-s4 fs-14">
          <li>{t('backup.previewFileCounts', { parts })}</li>
          <li>
            {t('backup.previewExportMeta', {
              v: preview.exportVersion,
              app: preview.backupAppVersion,
              when: formatDate(preview.exportedAt, locale)
            })}
          </li>
          {preview.deviceLabel ? (
            <li>{t('backup.previewDeviceLabel', { device: preview.deviceLabel })}</li>
          ) : null}
        </ul>

        {conflicts > 0 || similar > 0 ? (
          <p className="fs-12 muted">
            {t('backup.previewOverlap', { conflicts, similar })}
            {preview.similarTruncated ? ` ${t('backup.previewOverlapTruncated')}` : ''}
          </p>
        ) : null}

        <fieldset className="stack-s8">
          <legend className="label">{t('backup.strategyTitle')}</legend>
          {(
            [
              ['replace', t('backup.strategyReplace'), t('backup.strategyReplaceHint')],
              ['merge', t('backup.strategyMerge'), t('backup.strategyMergeHint')]
            ] as const
          ).map(([value, label, hint]) => (
            <label key={value} className="row row-start gap-s8 bordered r-md p-s10 cursor-pointer">
              <input
                type="radio"
                name="import-strategy"
                className="checkbox"
                checked={strategy === value}
                onChange={() => setStrategy(value)}
              />
              <span>
                <span className="block fs-14 fw-500">{label}</span>
                <span className="block fs-12 muted leading-relaxed">{hint}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {strategy === 'merge' ? (
          <fieldset className="stack-s8">
            <legend className="label">{t('backup.duplicateTitle')}</legend>
            {(
              [
                ['keep_local', t('backup.duplicateKeepLocal')],
                ['prefer_import', t('backup.duplicatePreferImport')]
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="row gap-s8 cursor-pointer fs-14">
                <input
                  type="radio"
                  name="import-duplicates"
                  className="checkbox"
                  checked={onDuplicateId === value}
                  onChange={() => setOnDuplicateId(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        ) : null}

        <div className="callout-warning fs-14">
          <p className="fw-500">{t('backup.restoreWarningTitle')}</p>
          <p className="mt-s4 leading-relaxed">
            {strategy === 'replace' ? t('backup.restoreWarningBody') : t('backup.mergeWarningBody')}
          </p>
        </div>

        <div className="row row-wrap gap-s12 bordered-t bordered pt-s16">
          <button type="button" className="btn btn-secondary" disabled={applying} onClick={onClose}>
            {t('backup.importCancel')}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={applying}
            onClick={() => onConfirm(preview.filePath, { strategy, onDuplicateId })}
          >
            {applying ? t('backup.importApplying') : t('backup.restoreConfirmButton')}
          </button>
        </div>
      </div>
    </div>
  )
}

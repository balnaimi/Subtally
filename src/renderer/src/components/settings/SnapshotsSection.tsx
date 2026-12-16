import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '../ConfirmDialog'
import { formatNumber, formatDate, toFormatLocale } from '../../lib/format'
import { formatUiError } from '../../lib/uiErrors'
import type { SnapshotInfo } from '../../types/backupIPC'

/**
 * Recovery copies the app took before an upgrade or a restore.
 *
 * They used to be files only a user who knew the userData folder could find;
 * listing them here makes an upgrade that went wrong recoverable from the UI.
 */
export function SnapshotsSection() {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const [snapshots, setSnapshots] = useState<SnapshotInfo[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [pending, setPending] = useState<SnapshotInfo | null>(null)

  const load = useCallback(async () => {
    try {
      setSnapshots(await window.api.listSnapshots())
    } catch {
      setSnapshots([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function restore(snapshot: SnapshotInfo) {
    setMsg(null)
    setBusy(true)
    try {
      const r = await window.api.restoreSnapshot(snapshot.path)
      if (r.ok) {
        setMsg(t('settings.snapshotsRestored'))
        window.setTimeout(() => window.location.reload(), 600)
      } else {
        setMsg(`${t('backup.error')} — ${formatUiError(t, r.error)}`)
      }
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  function sizeLabel(bytes: number): string {
    const mb = bytes / (1024 * 1024)
    if (mb >= 1) {
      return `${formatNumber(mb, locale, { maximumFractionDigits: 1 })} ${t('settings.snapshotsUnitMb')}`
    }
    return `${formatNumber(Math.max(1, Math.round(bytes / 1024)), locale)} ${t('settings.snapshotsUnitKb')}`
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('settings.snapshotsTitle')}</h3>
      <p className="fs-14 leading-relaxed muted">{t('settings.snapshotsHint')}</p>

      {snapshots === null ? (
        <p className="fs-13 muted">{t('common.loading')}</p>
      ) : snapshots.length === 0 ? (
        <p className="fs-13 muted">{t('settings.snapshotsEmpty')}</p>
      ) : (
        <ul className="stack-s8">
          {snapshots.map((s) => (
            <li
              key={s.path}
              className="row row-between gap-s12 bordered r-md p-s12 fs-12"
              data-testid="snapshot-row"
            >
              <div className="grow truncate">
                <p className="fw-500">
                  {s.kind === 'migration'
                    ? t('settings.snapshotsKindMigration')
                    : t('settings.snapshotsKindRestore')}
                  {s.schemaVersion != null
                    ? ` — ${t('settings.snapshotsSchema', { v: s.schemaVersion })}`
                    : ''}
                </p>
                <p className="muted">
                  {formatDate(s.createdAt, locale)} • {sizeLabel(s.sizeBytes)}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary grow-0"
                disabled={busy}
                onClick={() => setPending(s)}
              >
                {t('settings.snapshotsRestore')}
              </button>
            </li>
          ))}
        </ul>
      )}

      {msg ? <p className="callout-muted">{msg}</p> : null}

      <ConfirmDialog
        open={pending !== null}
        title={t('settings.snapshotsConfirmTitle')}
        message={t('settings.snapshotsConfirmBody', { file: pending?.fileName ?? '' })}
        confirmLabel={t('settings.snapshotsRestore')}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) return restore(pending)
        }}
      />
    </section>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from './ConfirmDialog'
import { formatDate, toFormatLocale } from '../lib/format'
import { formatUiError } from '../lib/uiErrors'
import {
  emptyTrash,
  listTrashEntries,
  removeTrashEntry,
  restoreTrashEntry,
  trashEntryExpiresAt,
  type TrashEntry
} from '../lib/trash'

export function TrashTab() {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const [entries, setEntries] = useState<TrashEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<TrashEntry | null>(null)
  const [confirmEmpty, setConfirmEmpty] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setEntries(await listTrashEntries())
      setError(null)
    } catch (err) {
      setError(formatUiError(t, err))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  async function restore(entry: TrashEntry) {
    setBusyId(entry.id)
    setMessage(null)
    try {
      const result = await restoreTrashEntry(entry.id)
      if (result.ok) {
        setMessage(t('trash.restoreSuccess', { title: result.title }))
      } else if (result.reason === 'conflict') {
        setMessage(t('trash.restoreConflict', { title: entry.label }))
      } else if (result.reason === 'missing') {
        setMessage(t('trash.restoreMissing'))
      } else {
        setMessage(t('trash.restoreInvalid'))
      }
      await load()
    } catch (err) {
      setMessage(formatUiError(t, err))
    } finally {
      setBusyId(null)
    }
  }

  async function deleteForever() {
    if (!pendingDelete) return
    const title = pendingDelete.label
    await removeTrashEntry(pendingDelete.id)
    setPendingDelete(null)
    setMessage(t('trash.deleteSuccess', { title }))
    await load()
  }

  async function clearAll() {
    await emptyTrash()
    setConfirmEmpty(false)
    setMessage(t('trash.emptySuccess'))
    await load()
  }

  return (
    <div className="stack-s12">
      <div className="row row-wrap row-between gap-s8">
        <p className="grow fs-14 muted">{t('trash.subtitle')}</p>
        {entries.length > 0 ? (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busyId !== null}
            onClick={() => setConfirmEmpty(true)}
          >
            {t('trash.emptyTrash')}
          </button>
        ) : null}
      </div>

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="callout-muted fs-14" role="status">
          {message}
        </p>
      ) : null}

      {loading ? (
        <p className="muted">{t('common.loading')}</p>
      ) : entries.length === 0 ? (
        <p className="muted">{t('trash.empty')}</p>
      ) : (
        <ul className="stack-s12">
          {entries.map((entry) => {
            const expires = trashEntryExpiresAt(entry.deleted_at)
            return (
              <li key={entry.id} className="card row row-wrap row-between gap-s12">
                <div className="min-0 grow">
                  <p className="fw-600 break-words">{entry.label}</p>
                  <p className="mt-s4 fs-12 muted">
                    {entry.kind === 'account' ? t('trash.kindAccount') : entry.kind}
                    {' · '}
                    {t('trash.deletedAt', {
                      date: formatDate(entry.deleted_at, locale)
                    })}
                  </p>
                  {expires ? (
                    <p className="mt-s2 fs-12 muted">
                      {t('trash.expiresAt', { date: formatDate(expires, locale) })}
                    </p>
                  ) : null}
                </div>
                <div className="row row-wrap gap-s6">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busyId !== null}
                    onClick={() => void restore(entry)}
                  >
                    {t('trash.restore')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busyId !== null}
                    onClick={() => setPendingDelete(entry)}
                  >
                    {t('trash.deleteForever')}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={t('trash.deleteForeverTitle')}
        message={t('trash.deleteForeverMessage', { title: pendingDelete?.label ?? '' })}
        confirmLabel={t('trash.deleteForeverConfirm')}
        variant="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={deleteForever}
      />
      <ConfirmDialog
        open={confirmEmpty}
        title={t('trash.emptyTitle')}
        message={t('trash.emptyMessage')}
        confirmLabel={t('trash.emptyConfirm')}
        variant="danger"
        onCancel={() => setConfirmEmpty(false)}
        onConfirm={clearAll}
      />
    </div>
  )
}

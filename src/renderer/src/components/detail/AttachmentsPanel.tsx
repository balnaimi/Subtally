import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '../ConfirmDialog'
import { Icon } from '../../icons'
import {
  deleteAttachment,
  insertAttachment,
  loadAttachmentData,
  loadAttachments,
  type AttachmentRow
} from '../../db/repo'
import { ATTACHMENT_MAX_BYTES, attachmentMimeForFile } from '../../../../shared/attachments'
import { formatDate, formatNumber, toFormatLocale } from '../../lib/format'
import { formatUiError } from '../../lib/uiErrors'

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error('attachment-read-failed'))
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('attachment-read-failed'))
        return
      }
      const comma = reader.result.indexOf(',')
      resolve(comma >= 0 ? reader.result.slice(comma + 1) : reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function AttachmentsPanel({ subscriptionId }: { subscriptionId: number }) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const inputRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<AttachmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [openBusyId, setOpenBusyId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pendingRemove, setPendingRemove] = useState<AttachmentRow | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setRows(await loadAttachments(subscriptionId))
      setError(null)
    } catch (err) {
      setError(formatUiError(t, err))
    } finally {
      setLoading(false)
    }
  }, [subscriptionId, t])

  useEffect(() => {
    void load()
  }, [load])

  function sizeLabel(bytes: number): string {
    if (bytes >= 1024 * 1024) {
      return `${formatNumber(bytes / (1024 * 1024), locale, {
        maximumFractionDigits: 1
      })} ${t('attachments.unitMb')}`
    }
    return `${formatNumber(Math.max(1, Math.round(bytes / 1024)), locale)} ${t('attachments.unitKb')}`
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return
    setBusy(true)
    setError(null)
    setMessage(null)
    let added = 0
    const errors = new Set<string>()
    try {
      for (const file of files) {
        const mime = attachmentMimeForFile(file.name)
        if (!mime) {
          errors.add(t('attachments.typeError'))
          continue
        }
        if (file.size > ATTACHMENT_MAX_BYTES) {
          errors.add(t('attachments.sizeError'))
          continue
        }
        if (file.size === 0) {
          errors.add(t('attachments.readError'))
          continue
        }
        try {
          const dataBase64 = await readFileAsBase64(file)
          await insertAttachment(subscriptionId, {
            fileName: file.name,
            mimeType: mime,
            sizeBytes: file.size,
            dataBase64
          })
          added += 1
        } catch {
          errors.add(t('attachments.saveError'))
        }
      }
      if (added > 0) setMessage(t('attachments.added', { count: added }))
      if (errors.size > 0) setError([...errors].join(' '))
      await load()
    } finally {
      setBusy(false)
    }
  }

  async function openAttachment(row: AttachmentRow) {
    setOpenBusyId(row.id)
    setError(null)
    try {
      const data = await loadAttachmentData(row.id)
      if (!data) {
        setError(t('attachments.loadError'))
        return
      }
      const result = await window.api.openAttachment({
        id: data.id,
        fileName: data.file_name,
        dataBase64: data.data_base64
      })
      if (!result.ok) setError(t('attachments.openError'))
    } catch (err) {
      setError(formatUiError(t, err))
    } finally {
      setOpenBusyId(null)
    }
  }

  async function removeAttachment() {
    if (!pendingRemove) return
    await deleteAttachment(pendingRemove.id)
    setPendingRemove(null)
    setMessage(t('attachments.removed'))
    await load()
  }

  return (
    <section className="card stack-s12">
      <div className="row row-wrap row-between gap-s8">
        <div className="min-0 grow">
          <h3 className="fw-600">{t('attachments.title')}</h3>
          <p className="mt-s4 fs-12 leading-relaxed muted">{t('attachments.hint')}</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
          className="hidden"
          onChange={(event) => void handleFiles(event)}
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <Icon name="plus" size={16} />
          {t('attachments.add')}
        </button>
      </div>

      {message ? (
        <p className="callout-muted fs-14" role="status">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="fs-14 muted">{t('attachments.loading')}</p>
      ) : rows.length === 0 ? (
        <p className="fs-14 muted">{t('attachments.empty')}</p>
      ) : (
        <ul className="bordered r-md">
          {rows.map((row) => (
            <li key={row.id} className="panel-row">
              <div className="min-0 grow">
                <p className="fs-14 fw-500 break-words">{row.file_name}</p>
                <p className="mt-s2 fs-12 muted">
                  {sizeLabel(row.size_bytes)}
                  {' · '}
                  {formatDate(row.created_at, locale)}
                </p>
              </div>
              <div className="row row-wrap gap-s6">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy || openBusyId === row.id}
                  onClick={() => void openAttachment(row)}
                >
                  {t('attachments.open')}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={busy}
                  onClick={() => setPendingRemove(row)}
                >
                  {t('attachments.remove')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={pendingRemove !== null}
        title={t('attachments.removeTitle')}
        message={t('attachments.removeMessage', { name: pendingRemove?.file_name ?? '' })}
        confirmLabel={t('attachments.removeConfirm')}
        variant="danger"
        onCancel={() => setPendingRemove(null)}
        onConfirm={removeAttachment}
      />
    </section>
  )
}

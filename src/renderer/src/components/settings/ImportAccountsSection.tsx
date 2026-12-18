import { useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  getPrimaryCurrencyCode,
  insertImportedFreeAccounts,
  loadSubscriptions
} from '../../db/repo'
import {
  AccountCsvImportError,
  annotateImportedAccounts,
  parseAccountCsv,
  type AnnotatedImportedAccount
} from '../../lib/accountCsvImport'

const MAX_IMPORT_BYTES = 5 * 1024 * 1024

interface ImportPreview {
  fileName: string
  format: string
  rowsRead: number
  skippedRows: number
  candidates: AnnotatedImportedAccount[]
}

/**
 * Imports logins from password-manager CSV exports as free accounts. The file
 * is read in the renderer, password columns are discarded during parsing, and
 * only normalized account fields are sent to SQLite.
 */
export function ImportAccountsSection() {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  function importErrorMessage(err: unknown): string {
    if (err instanceof AccountCsvImportError) {
      if (err.code === 'empty') return t('accountImport.errorEmpty')
      if (err.code === 'unsupported') return t('accountImport.errorUnsupported')
      return t('accountImport.errorInvalid')
    }
    return t('accountImport.errorRead')
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setMessage(null)
    setError(null)
    setPreview(null)
    if (file.size > MAX_IMPORT_BYTES) {
      setError(t('accountImport.tooLarge'))
      return
    }
    setBusy(true)
    try {
      const [text, existing] = await Promise.all([
        file.text(),
        loadSubscriptions({ subscriptionStatus: 'active' })
      ])
      const parsed = parseAccountCsv(text)
      const candidates = annotateImportedAccounts(parsed.candidates, existing)
      setPreview({
        fileName: file.name,
        format: parsed.format,
        rowsRead: parsed.rowsRead,
        skippedRows: parsed.skippedRows,
        candidates
      })
      if (parsed.candidates.length === 0) {
        setError(t('accountImport.noCandidates'))
      }
    } catch (err) {
      setError(importErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const duplicateCount = preview?.candidates.filter((row) => row.duplicate).length ?? 0
  const readyCandidates =
    preview?.candidates.filter((row) => !skipDuplicates || !row.duplicate) ?? []

  async function handleImport() {
    if (!preview || readyCandidates.length === 0) return
    setBusy(true)
    setMessage(null)
    setError(null)
    try {
      const currency = await getPrimaryCurrencyCode()
      await insertImportedFreeAccounts(readyCandidates, currency)
      setMessage(t('accountImport.success', { count: readyCandidates.length }))
      setPreview(null)
    } catch {
      setError(t('accountImport.errorImport'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section id="import-accounts" className="card stack-s16">
      <div>
        <h3 className="fs-16 fw-600">{t('accountImport.title')}</h3>
        <p className="mt-s4 fs-14 leading-relaxed muted">{t('accountImport.hint')}</p>
        <p className="mt-s4 fs-12 leading-relaxed muted">{t('accountImport.formats')}</p>
        <p className="mt-s2 fs-12 leading-relaxed muted">{t('accountImport.privacy')}</p>
      </div>

      <div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(event) => void handleFileChange(event)}
        />
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {t('accountImport.choose')}
        </button>
      </div>

      {preview ? (
        <div className="bordered r-md stack-s8 p-s12">
          <p className="fs-12 muted">{t('accountImport.file', { name: preview.fileName })}</p>
          <p className="fs-12 muted">
            {t('accountImport.format', { format: preview.format })}
          </p>
          <ul className="list-disc stack-s4 fs-13">
            <li>{t('accountImport.entries', { total: preview.rowsRead })}</li>
            <li>{t('accountImport.ready', { count: readyCandidates.length })}</li>
            <li>{t('accountImport.duplicates', { count: duplicateCount })}</li>
            <li>{t('accountImport.skipped', { count: preview.skippedRows })}</li>
          </ul>
          <label className="row gap-s8 fs-14 cursor-pointer">
            <input
              type="checkbox"
              className="checkbox"
              checked={skipDuplicates}
              onChange={(event) => setSkipDuplicates(event.target.checked)}
            />
            <span>{t('accountImport.skipDuplicates')}</span>
          </label>
          <p className="fs-12 muted">{t('accountImport.freeNote')}</p>
          <div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || readyCandidates.length === 0}
              onClick={() => void handleImport()}
            >
              {busy ? t('accountImport.importing') : t('accountImport.importButton')}
            </button>
          </div>
          {readyCandidates.length === 0 && !error ? (
            <p className="fs-12 muted">{t('accountImport.nothing')}</p>
          ) : null}
        </div>
      ) : null}

      {message ? (
        <p className="callout-muted fs-14">
          {message}{' '}
          <Link to="/accounts" className="fw-600">
            {t('accountImport.viewAccounts')}
          </Link>
        </p>
      ) : null}
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  )
}

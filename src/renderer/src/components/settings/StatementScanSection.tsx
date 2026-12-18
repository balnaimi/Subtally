import { useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { loadSubscriptions } from '../../db/repo'
import { formatDate, formatMoney, toFormatLocale } from '../../lib/format'
import {
  detectRecurringCharges,
  parseStatementCsv,
  StatementCsvError,
  type RecurringCharge
} from '../../lib/statementScan'

const MAX_SCAN_BYTES = 10 * 1024 * 1024

const PERIOD_KEYS: Record<RecurringCharge['period'], string> = {
  weekly: 'statementScan.periodWeekly',
  biweekly: 'statementScan.periodBiweekly',
  monthly: 'statementScan.periodMonthly',
  quarterly: 'statementScan.periodQuarterly',
  semiannual: 'statementScan.periodSemiannual',
  yearly: 'statementScan.periodYearly'
}

interface ScanPreview {
  fileName: string
  rowsRead: number
  skippedRows: number
  recurring: RecurringCharge[]
}

function titleFromKey(key: string): string {
  return key
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function addAccountHref(charge: RecurringCharge): string {
  const params = new URLSearchParams()
  const title = titleFromKey(charge.key)
  if (title) params.set('title', title)
  const domain = charge.merchant
    .split(/\s+/)
    .map((token) => token.replace(/[),.;]+$/g, ''))
    .find((token) => /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(token))
  if (domain) params.set('website', domain)
  return params.toString() ? `/new?${params.toString()}` : '/new'
}

/** Finds repeating statement merchants and offers a prefilled account form. */
export function StatementScanSection() {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<ScanPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function scanErrorMessage(err: unknown): string {
    if (err instanceof StatementCsvError) {
      if (err.code === 'empty') return t('statementScan.errorEmpty')
      if (err.code === 'unsupported') return t('statementScan.errorUnsupported')
      return t('statementScan.errorInvalid')
    }
    return t('statementScan.errorRead')
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    setPreview(null)
    if (file.size > MAX_SCAN_BYTES) {
      setError(t('statementScan.tooLarge'))
      return
    }
    setBusy(true)
    try {
      const [text, accounts] = await Promise.all([
        file.text(),
        loadSubscriptions({ subscriptionStatus: 'active' })
      ])
      const parsed = parseStatementCsv(text)
      const recurring = detectRecurringCharges(parsed.transactions, accounts)
      setPreview({
        fileName: file.name,
        rowsRead: parsed.rowsRead,
        skippedRows: parsed.skippedRows,
        recurring
      })
    } catch (err) {
      setError(scanErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const matchedCount = preview?.recurring.filter((row) => row.matchedAccountId != null).length ?? 0

  return (
    <section id="statement-scan" className="card stack-s16">
      <div>
        <h3 className="fs-16 fw-600">{t('statementScan.title')}</h3>
        <p className="mt-s4 fs-14 leading-relaxed muted">{t('statementScan.hint')}</p>
        <p className="mt-s2 fs-12 leading-relaxed muted">{t('statementScan.advice')}</p>
        <p className="mt-s2 fs-12 leading-relaxed muted">{t('statementScan.privacy')}</p>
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
          {t('statementScan.choose')}
        </button>
      </div>

      {preview ? (
        <div className="bordered r-md stack-s12 p-s12">
          <p className="fs-12 muted">{t('statementScan.file', { name: preview.fileName })}</p>
          <ul className="list-disc stack-s4 fs-13">
            <li>{t('statementScan.entries', { count: preview.rowsRead })}</li>
            <li>{t('statementScan.skipped', { count: preview.skippedRows })}</li>
            <li>{t('statementScan.recurring', { count: preview.recurring.length })}</li>
            <li>{t('statementScan.matches', { count: matchedCount })}</li>
          </ul>
          <p className="fs-12 muted">{t('statementScan.amountNote')}</p>

          {preview.recurring.length === 0 ? (
            <p className="fs-14 muted">{t('statementScan.noRecurring')}</p>
          ) : (
            <ul className="stack-s8">
              {preview.recurring.map((charge) => (
                <li key={charge.key} className="panel-row">
                  <div className="grow">
                    <p className="fs-14 fw-500 break-words">{charge.merchant}</p>
                    <p className="mt-s2 fs-12 muted">
                      {t('statementScan.occurrenceLine', {
                        count: charge.occurrences,
                        period: t(PERIOD_KEYS[charge.period])
                      })}
                    </p>
                    <p className="fs-12 muted">
                      {t('statementScan.lastLine', {
                        date: formatDate(charge.lastDate, locale)
                      })}{' '}
                      ·{' '}
                      {t('statementScan.amountLine', {
                        amount: formatMoney(charge.amount, charge.currency ?? '', locale)
                      })}
                    </p>
                    <p
                      className={`mt-s2 fs-12 ${
                        charge.matchedAccountId != null ? 'tone-success' : 'muted'
                      }`}
                    >
                      {charge.matchedAccountId != null
                        ? t('statementScan.matched', {
                            title: charge.matchedAccountTitle ?? ''
                          })
                        : t('statementScan.noMatch')}
                    </p>
                  </div>
                  <div className="row row-wrap gap-s6">
                    {charge.matchedAccountId != null ? (
                      <Link
                        to={`/sub/${charge.matchedAccountId}`}
                        className="btn btn-secondary btn-sm no-underline"
                      >
                        {t('statementScan.openAccount')}
                      </Link>
                    ) : null}
                    <Link
                      to={addAccountHref(charge)}
                      className="btn btn-secondary btn-sm no-underline"
                    >
                      {t('statementScan.addAccount')}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  )
}

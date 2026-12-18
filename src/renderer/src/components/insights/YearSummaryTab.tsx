import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { format, type Locale } from 'date-fns'
import { loadYearReview, type YearReview } from '../../db/repo'
import { formatDate, formatMoney, formatNumber, type FormatLocale } from '../../lib/format'
import { toLocalIsoDate } from '../../../../shared/date'

export function YearSummaryTab({
  years,
  primaryCode,
  locale,
  dateLocale
}: {
  years: { year: string; total: number }[]
  primaryCode: string
  locale: FormatLocale
  dateLocale: Locale
}) {
  const { t } = useTranslation()
  const [year, setYear] = useState('')
  const [review, setReview] = useState<YearReview | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pdfMsg, setPdfMsg] = useState<string | null>(null)

  useEffect(() => {
    if (years.length === 0) {
      setYear('')
      return
    }
    if (years.some((row) => row.year === year)) return
    const current = String(new Date().getFullYear())
    setYear(years.find((row) => row.year === current)?.year ?? years[0]?.year ?? '')
  }, [year, years])

  useEffect(() => {
    if (!year) {
      setReview(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    setPdfMsg(null)
    setReview(null)
    void loadYearReview(year)
      .then((data) => {
        if (!cancelled) setReview(data)
      })
      .catch(() => {
        if (!cancelled) setError(t('insights.yearLoadError'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [t, year])

  async function savePdf() {
    if (!year || !review) return
    setSaving(true)
    setPdfMsg(null)
    try {
      const result = await window.api.saveReportPdf(`subtally-annual-${year}.pdf`)
      if (result.ok) setPdfMsg(t('insights.yearSaveSuccess', { path: result.path }))
      else if (result.canceled) setPdfMsg(t('insights.yearSaveCanceled'))
      else setPdfMsg(t('insights.yearSaveFailed'))
    } catch {
      setPdfMsg(t('insights.yearSaveFailed'))
    } finally {
      setSaving(false)
    }
  }

  if (years.length === 0) {
    return <p className="panel px-s16 py-s24 fs-14 muted">{t('insights.historyEmpty')}</p>
  }

  const peak = review?.months.reduce<(typeof review.months)[number] | null>(
    (best, row) => (best == null || row.total > best.total ? row : best),
    null
  )
  const peakLabel = peak
    ? format(
        new Date(Number(peak.ym.slice(0, 4)), Number(peak.ym.slice(5, 7)) - 1, 1),
        'MMMM yyyy',
        { locale: dateLocale }
      )
    : '—'

  return (
    <div className="stack-s16">
      <div className="row row-wrap row-between gap-s8 no-print">
        <div>
          <label className="label" htmlFor="year-review-year">
            {t('insights.yearPickerLabel')}
          </label>
          <select
            id="year-review-year"
            className="select min-h-s36 fs-14"
            value={year}
            onChange={(event) => setYear(event.target.value)}
          >
            {years.map((row) => (
              <option key={row.year} value={row.year}>
                {row.year}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={loading || saving || !review || review.paymentCount === 0}
          onClick={() => void savePdf()}
        >
          {saving ? t('insights.yearSavingPdf') : t('insights.yearSavePdf')}
        </button>
      </div>

      {pdfMsg ? <p className="no-print fs-12 muted">{pdfMsg}</p> : null}
      {error ? (
        <p className="alert no-print" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <p className="no-print fs-14 muted">{t('common.loading')}</p> : null}

      {!loading && review ? (
        review.paymentCount === 0 ? (
          <p className="report-print panel px-s16 py-s24 fs-14 muted">
            {t('insights.yearEmpty', { year })}
          </p>
        ) : (
          <div className="report-print stack-s16">
            <header>
              <h2 className="page-title">{t('insights.yearTitle', { year })}</h2>
              <p className="page-subtitle">{t('insights.yearHint')}</p>
            </header>

            <div className="stat-grid">
              <article className="stat-card stat-card-compact">
                <p className="stat-label">{t('insights.yearTotal')}</p>
                <p className="stat-value fs-18">{formatMoney(review.total, primaryCode, locale)}</p>
              </article>
              <article className="stat-card stat-card-compact">
                <p className="stat-label">{t('insights.yearPayments')}</p>
                <p className="stat-value">{formatNumber(review.paymentCount, locale)}</p>
              </article>
              <article className="stat-card stat-card-compact">
                <p className="stat-label">{t('insights.yearAccounts')}</p>
                <p className="stat-value">{formatNumber(review.accountCount, locale)}</p>
              </article>
              <article className="stat-card stat-card-compact">
                <p className="stat-label">{t('insights.yearPeakMonth')}</p>
                <p className="stat-value fs-18">{peakLabel}</p>
                {peak ? (
                  <p className="mt-s2 fs-11 muted">
                    {formatMoney(peak.total, primaryCode, locale)}
                  </p>
                ) : null}
              </article>
            </div>

            <div className="grid-2 grid-2-top">
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3 className="card-title">{t('insights.yearTopAccounts')}</h3>
                    <p className="mt-s2 fs-12 muted">{t('insights.yearTopAccountsHint')}</p>
                  </div>
                </div>
                {review.accounts.length === 0 ? (
                  <p className="px-s16 py-s24 fs-14 muted">{t('insights.yearNoAccounts')}</p>
                ) : (
                  <ul>
                    {review.accounts.map((row) => (
                      <li key={row.id} className="panel-row">
                        <div className="grow">
                          <Link to={`/sub/${row.id}`} className="fw-500">
                            {row.title}
                          </Link>
                          <p className="mt-s2 fs-12 muted">
                            {t('insights.historyPaymentsCount', { count: row.count })}
                          </p>
                        </div>
                        <span className="grow-0 fw-500">
                          {formatMoney(row.total, primaryCode, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h3 className="card-title">{t('insights.yearMonthly')}</h3>
                </div>
                <ul>
                  {review.months.map((row) => (
                    <li key={row.ym} className="panel-row">
                      <span className="fs-13">
                        {format(
                          new Date(Number(row.ym.slice(0, 4)), Number(row.ym.slice(5, 7)) - 1, 1),
                          'MMMM yyyy',
                          { locale: dateLocale }
                        )}
                      </span>
                      <span className="grow-0 fs-13 fw-500">
                        {formatMoney(row.total, primaryCode, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="panel">
              <div className="panel-head">
                <h3 className="card-title">{t('insights.yearPriceChanges')}</h3>
              </div>
              {review.priceChanges.length === 0 ? (
                <p className="px-s16 py-s24 fs-14 muted">{t('insights.yearNoPriceChanges')}</p>
              ) : (
                <ul>
                  {review.priceChanges.slice(0, 8).map((row) => {
                    const before = Number(row.old_value)
                    const after = Number(row.new_value)
                    const pct =
                      Number.isFinite(before) && Number.isFinite(after) && before !== 0
                        ? ((after - before) / before) * 100
                        : null
                    return (
                      <li key={row.id} className="panel-row">
                        <div className="grow">
                          <Link to={`/sub/${row.subscription_id}`} className="fw-500">
                            {row.subscription_title}
                          </Link>
                          <p className="mt-s2 fs-12" dir="ltr">
                            {row.old_value ?? '—'} → {row.new_value ?? '—'} {row.currency_code}
                          </p>
                          <p className="mt-s2 fs-11 muted">{formatDate(row.changed_at, locale)}</p>
                        </div>
                        {pct !== null ? (
                          <span
                            className={`grow-0 fs-12 fw-500 ${
                              pct > 0 ? 'tone-danger' : 'tone-success'
                            }`}
                          >
                            {pct > 0
                              ? t('insights.priceIncrease', {
                                  percent: Math.round(pct)
                                })
                              : t('insights.priceDecrease', {
                                  percent: Math.abs(Math.round(pct))
                                })}
                          </span>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <p className="fs-11 muted">
              {t('insights.yearPrepared', { date: formatDate(toLocalIsoDate(), locale) })}
            </p>
          </div>
        )
      ) : null}
    </div>
  )
}

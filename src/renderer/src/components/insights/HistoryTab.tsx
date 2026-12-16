import { useMemo, type Dispatch, type SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import { format, type Locale } from 'date-fns'
import type { PaymentHistoryDetailRow } from '../../db/repo'
import { formatMoney, type FormatLocale } from '../../lib/format'
import { chipClass, type HistFilter, type HistSort } from './helpers'

export function HistoryTab({
  histPayments,
  histYears,
  histMonths,
  primaryCode,
  locale,
  dateLocale,
  uiLanguage,
  histFilter,
  setHistFilter,
  histMonth,
  setHistMonth,
  histSubId,
  setHistSubId,
  histSort,
  setHistSort
}: {
  histPayments: PaymentHistoryDetailRow[]
  histYears: { year: string; total: number }[]
  histMonths: { ym: string; total: number }[]
  primaryCode: string
  locale: FormatLocale
  dateLocale: Locale
  uiLanguage: string
  histFilter: HistFilter
  setHistFilter: Dispatch<SetStateAction<HistFilter>>
  histMonth: string
  setHistMonth: Dispatch<SetStateAction<string>>
  histSubId: number | ''
  setHistSubId: Dispatch<SetStateAction<number | ''>>
  histSort: HistSort
  setHistSort: Dispatch<SetStateAction<HistSort>>
}) {
  const { t } = useTranslation()

  const histSubsWithPayments = useMemo(() => {
    const seen = new Map<number, string>()
    for (const p of histPayments) {
      if (!seen.has(p.subscription_id)) seen.set(p.subscription_id, p.subscription_title)
    }
    return [...seen.entries()]
      .map(([id, title]) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title, uiLanguage))
  }, [histPayments, uiLanguage])

  const filteredHistPayments = useMemo(() => {
    let rows = histPayments
    if (histFilter === 'month') {
      if (histMonth !== '') {
        rows = rows.filter((p) => p.paid_at.slice(0, 7) === histMonth)
      }
    } else if (histSubId !== '') {
      rows = rows.filter((p) => p.subscription_id === histSubId)
    }
    const dir = histSort === 'desc' ? -1 : 1
    return [...rows].sort((a, b) => {
      const byDate = a.paid_at.localeCompare(b.paid_at) * dir
      return byDate !== 0 ? byDate : (a.id - b.id) * dir
    })
  }, [histPayments, histFilter, histMonth, histSubId, histSort])

  const filteredHistTotal = useMemo(
    () => filteredHistPayments.reduce((s, p) => s + (p.amount_qar ?? 0), 0),
    [filteredHistPayments]
  )

  return (
    <div className="stack-s12">
      {histPayments.length === 0 ? (
        <p className="panel px-s16 py-s24 fs-14 muted">{t('insights.historyEmpty')}</p>
      ) : (
        <>
          <section className="panel">
            <div className="panel-head">
              <p className="fs-12 muted">{t('insights.historyExplain')}</p>
            </div>
            <div className="stack-s8 bordered-b bordered px-s12 py-s8">
              <div className="row row-wrap gap-s6">
                <button
                  type="button"
                  className={chipClass(histFilter === 'month')}
                  onClick={() => setHistFilter('month')}
                >
                  {t('insights.historyFilterMonth')}
                </button>
                <button
                  type="button"
                  className={chipClass(histFilter === 'subscription')}
                  onClick={() => setHistFilter('subscription')}
                >
                  {t('insights.historyFilterSub')}
                </button>
              </div>
              {histFilter === 'month' ? (
                <select
                  id="hist-month-pick"
                  className="select min-h-s36 fs-14"
                  value={histMonth}
                  onChange={(e) => setHistMonth(e.target.value)}
                >
                  <option value="">{t('insights.historyAllMonths')}</option>
                  {histMonths.map((row) => {
                    const [y, m] = row.ym.split('-').map(Number)
                    const label = format(new Date(y, m - 1, 1), 'MMMM yyyy', {
                      locale: dateLocale
                    })
                    return (
                      <option key={row.ym} value={row.ym}>
                        {label}
                      </option>
                    )
                  })}
                </select>
              ) : (
                <select
                  id="hist-sub-pick"
                  className="select min-h-s36 fs-14"
                  value={histSubId === '' ? '' : String(histSubId)}
                  onChange={(e) => {
                    const v = e.target.value
                    setHistSubId(v === '' ? '' : Number(v))
                  }}
                >
                  <option value="">{t('insights.historyAllSubs')}</option>
                  {histSubsWithPayments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              )}
              <div className="row row-wrap gap-s6">
                <button
                  type="button"
                  className={chipClass(histSort === 'desc')}
                  onClick={() => setHistSort('desc')}
                >
                  {t('insights.historySortNewest')}
                </button>
                <button
                  type="button"
                  className={chipClass(histSort === 'asc')}
                  onClick={() => setHistSort('asc')}
                >
                  {t('insights.historySortOldest')}
                </button>
              </div>
              <p className="fs-12">
                {t('insights.historyPaymentsCount', { count: filteredHistPayments.length })}
                {filteredHistPayments.length > 0 ? (
                  <>
                    {' — '}
                    {t('insights.historyPaymentsTotal', {
                      amount: formatMoney(filteredHistTotal, primaryCode, locale)
                    })}
                  </>
                ) : null}
              </p>
            </div>

            {filteredHistPayments.length === 0 ? (
              <p className="px-s16 py-s16 fs-14 muted">{t('insights.historyEmptyFilter')}</p>
            ) : (
              <ul className="max-h-88 divide-y scroll-y">
                {filteredHistPayments.map((p) => {
                  const paidLabel = format(new Date(p.paid_at.slice(0, 10)), 'd MMM yyyy', {
                    locale: dateLocale
                  })
                  const primaryAmt = p.amount_qar ?? p.amount_original ?? 0
                  const showOrig =
                    p.amount_original != null &&
                    p.currency &&
                    p.currency.toUpperCase() !== primaryCode.toUpperCase()
                  return (
                    <li key={p.id} className="list-row">
                      <div className="min-0">
                        <p className="truncate fw-500">{p.subscription_title}</p>
                        <p className="muted">{paidLabel}</p>
                      </div>
                      <div className="grow-0 end-text">
                        <p className="fw-600 tone-success">
                          {formatMoney(primaryAmt, primaryCode, locale)}
                        </p>
                        {showOrig ? (
                          <p className="muted">
                            {formatMoney(p.amount_original!, p.currency ?? primaryCode, locale)}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <details className="panel fs-14">
            <summary className="cursor-pointer px-s12 py-s10 fs-14 fw-600">
              {t('insights.historyTotalsFold')}
            </summary>
            <div className="grid gap-s16 bordered-t bordered px-s12 py-s8 grid-cols-2">
              <div>
                <h4 className="mb-s4 fs-12 fw-600 muted">{t('insights.historyByYear')}</h4>
                <ul className="max-h-s144 stack-s2 scroll-y">
                  {histYears.map((row) => (
                    <li key={row.year} className="row row-between gap-s8 fs-12 py-s2">
                      <span>{row.year}</span>
                      <span className="fw-500 tone-success">
                        {formatMoney(row.total, primaryCode, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-s4 fs-12 fw-600 muted">{t('insights.historyByMonth')}</h4>
                <ul className="max-h-s144 stack-s2 scroll-y">
                  {histMonths.map((row) => (
                    <li key={row.ym} className="row row-between gap-s8 fs-12 py-s2">
                      <span dir="ltr" className="mono">
                        {row.ym}
                      </span>
                      <span className="fw-500 tone-success">
                        {formatMoney(row.total, primaryCode, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        </>
      )}
    </div>
  )
}

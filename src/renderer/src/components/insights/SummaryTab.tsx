import { useTranslation } from 'react-i18next'
import type { statsSummary } from '../../db/repo'
import { formatMoney, formatNumber, type FormatLocale } from '../../lib/format'
import { HomeCashflowCompact } from '../HomeCashflowCompact'
import { StatsGridSkeleton } from '../LoadingSkeleton'

export function SummaryTab({
  summary,
  primaryCode,
  locale,
  busy,
  msg,
  onRefresh
}: {
  summary: Awaited<ReturnType<typeof statsSummary>> | null
  primaryCode: string
  locale: FormatLocale
  busy: boolean
  msg: string | null
  onRefresh: () => void
}) {
  const { t } = useTranslation()
  const primary = summary?.primaryCode ?? primaryCode

  return (
    <div className="stack-s16">
      {!summary ? (
        <StatsGridSkeleton />
      ) : (
        <>
          <div className="stat-grid">
            <article className="stat-card stat-card-compact">
              <p className="stat-label">{t('insights.dueThisMonth')}</p>
              <p className="stat-value">{formatNumber(summary.currentMonth.dueCount, locale)}</p>
              <p className="mt-s2 fs-11 muted">
                {formatMoney(summary.currentMonth.totalPrimary, primary, locale)}
              </p>
            </article>
            <article className="stat-card stat-card-compact">
              <p className="stat-label">{t('insights.dueNextMonth')}</p>
              <p className="stat-value">{formatNumber(summary.nextMonth.dueCount, locale)}</p>
              <p className="mt-s2 fs-11 muted">
                {formatMoney(summary.nextMonth.totalPrimary, primary, locale)}
              </p>
            </article>
            <article className="stat-card stat-card-compact">
              <p className="stat-label">{t('insights.due30')}</p>
              <p className="stat-value">{formatNumber(summary.due30Projected.dueCount, locale)}</p>
              <p className="mt-s2 fs-11 muted">
                {formatMoney(summary.due30Projected.totalPrimary, primary, locale)}
              </p>
            </article>
            <article className="stat-card stat-card-compact">
              <p className="stat-label">{t('stats.recurringAccounts')}</p>
              <p className="stat-value">{formatNumber(summary.recurringCount, locale)}</p>
              <p className="mt-s2 fs-11 muted">{t('stats.recurringAccountsHint')}</p>
            </article>
          </div>

          <div className="grid-2 grid-2-top">
            <HomeCashflowCompact summary={summary} primaryCode={primary} />
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2 className="card-title">{t('insights.exchangeTitle')}</h2>
                  <p className="mt-s2 fs-12 muted">{t('insights.exchangeHint')}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-ghost min-h-s32 fs-12"
                  onClick={onRefresh}
                >
                  {t('stats.refreshFx')}
                </button>
              </div>
              {msg ? <p className="px-s12 pb-s12 fs-12 fw-500 tone-success">{msg}</p> : null}
              {summary.byCategory.length > 0 ? (
                <div className="bordered-t bordered px-s12 py-s10">
                  <p className="fs-11 fw-600 muted">{t('insights.byCategoryThisMonth')}</p>
                  <ul className="mt-s6 max-h-s192 stack-s4 scroll-y">
                    {summary.byCategory.map((row) => (
                      <li key={row.name} className="row row-between gap-s8 fs-12">
                        <span className="truncate">{row.name}</span>
                        <span className="grow-0 fw-500">
                          {formatMoney(row.amountPrimary, primary, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          </div>

          {summary.byHolder.length > 0 ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2 className="card-title">{t('insights.byHolderTitle')}</h2>
                  <p className="mt-s2 fs-12 muted">{t('insights.byHolderHint')}</p>
                </div>
              </div>
              <ul className="bordered-t bordered px-s12 py-s10 stack-s4">
                {summary.byHolder.map((row) => (
                  <li key={row.name} className="row row-between gap-s8 fs-12">
                    <span className="truncate">{row.name}</span>
                    <span className="grow-0 fw-500">
                      {formatMoney(row.amountPrimary, primary, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  )
}

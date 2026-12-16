import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { formatMoney, formatNumber, toFormatLocale } from '../lib/format'
import type { statsSummary } from '../db/repo'

type Summary = Awaited<ReturnType<typeof statsSummary>>

type Props = {
  summary: Summary
  primaryCode: string
}

export function HomeCashflowCompact({ summary, primaryCode }: Props) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const items = [
    {
      label: t('home.cashflowPaid'),
      value: summary.currentMonth.totalPrimary,
      count: summary.currentMonth.dueCount,
      tone: 'bg-success-soft'
    },
    {
      label: t('home.cashflowRemaining'),
      value: summary.nextMonth.totalPrimary,
      count: summary.nextMonth.dueCount,
      tone: 'bg-primary-soft'
    },
    {
      label: t('home.cashflowSpent'),
      value: summary.due30Projected.totalPrimary,
      count: summary.due30Projected.dueCount,
      tone: 'bg-info-soft'
    },
    {
      label: t('insights.projectedYear'),
      value: summary.currentYearProjected.totalPrimary,
      count: summary.currentYearProjected.dueCount,
      tone: 'bg-primary-soft'
    }
  ]
  const max = Math.max(...items.map((i) => i.value), 1)

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('home.cashflowTitle')}</h2>
          <p className="mt-s2 fs-12 muted">{t('home.cashflowHint')}</p>
        </div>
        <Link to="/insights" className="btn btn-ghost min-h-s32 fs-12 no-underline">
          {t('home.viewInsights')}
        </Link>
      </div>
      <div className="grid gap-s8 px-s12 pb-s12 grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="r-md bordered bg-surface-2 px-s10 py-s8">
            <div className="row row-baseline row-between gap-s8">
              <span className="fs-11 muted">{item.label}</span>
              <span className="fs-10 muted">{formatNumber(item.count, locale)}</span>
            </div>
            <p className="mt-s2 fs-14 fw-700">{formatMoney(item.value, primaryCode, locale)}</p>
            <div className="mt-s6 h-s6 overflow-hidden r-full bg-surface-2">
              <div
                className={`h-full r-full ${item.tone}`}
                style={{ width: `${Math.max(4, (item.value / max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      {summary.byCategory.length > 0 ? (
        <div className="bordered-t bordered px-s12 py-s10">
          <p className="fs-11 fw-600 muted">{t('home.topCategories')}</p>
          <ul className="mt-s6 stack-s4">
            {summary.byCategory.slice(0, 3).map((c) => (
              <li key={c.name} className="row row-between gap-s8 fs-12">
                <span className="truncate">{c.name}</span>
                <span className="grow-0 fw-500">
                  {formatMoney(c.amountPrimary, primaryCode, locale)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}

import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { formatMoney, toFormatLocale } from '../lib/format'
import type { BudgetStatus } from '../lib/budget'

interface BudgetBannerProps {
  status: BudgetStatus
  primaryCode: string
  compact?: boolean
}

export function BudgetBanner({ status, primaryCode, compact = false }: BudgetBannerProps) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  if (!status.enabled) return null

  const tone = status.over
    ? 'bordered-danger bg-danger-soft'
    : status.pct >= 85
      ? 'bordered-warning bg-warning-soft'
      : 'bordered-success bg-success-soft'

  return (
    <section className={`panel ${tone}`}>
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('budget.title')}</h2>
          <p className="mt-s2 fs-12 muted">
            {formatMoney(status.spent, primaryCode, locale)} /{' '}
            {formatMoney(status.limit, primaryCode, locale)}
          </p>
        </div>
        <Link to="/settings" className="btn btn-ghost min-h-s32 fs-12 no-underline">
          {t('home.budgetAdjust')}
        </Link>
      </div>
      <div className={compact ? 'px-s12 pb-s12' : 'px-s16 pb-s16'}>
        <div className="h-s8 overflow-hidden r-full bg-surface-2">
          <div
            className={`h-full r-full transition-all ${
              status.over
                ? 'bg-danger-soft'
                : status.pct >= 85
                  ? 'bg-warning-soft'
                  : 'bg-success-soft'
            }`}
            style={{ width: `${Math.min(100, status.pct)}%` }}
          />
        </div>
        <p className="mt-s8 fs-12">
          {status.over
            ? t('budget.over', {
                amount: formatMoney(status.spent - status.limit, primaryCode, locale)
              })
            : t('budget.remaining', {
                amount: formatMoney(status.remaining, primaryCode, locale)
              })}
        </p>
      </div>
    </section>
  )
}

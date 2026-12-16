import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate, formatNumber, type FormatLocale } from '../../lib/format'
import type { DormantRow } from '../../lib/insightsExtra'

/**
 * Accounts that still auto-renew but have gone a while without a payment.
 * Purely presentational: the caller supplies `rows` from
 * `findDormantSubscriptions` and decides what `onOpen` does. `primaryCode` is
 * part of the panel contract for consistency with the other insights panels,
 * although this list carries no money amounts.
 */
export function DormantPanel({
  rows,
  locale,
  onOpen,
  months
}: {
  rows: DormantRow[]
  primaryCode: string
  locale: FormatLocale
  /** Opens the account detail screen. */
  onOpen: (id: number) => void
  /** Threshold in months, shown in the hint text. */
  months: number
}): ReactElement {
  const { t } = useTranslation()

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('insights.dormantTitle')}</h2>
          <p className="mt-s2 fs-12 muted">
            {t('insights.dormantHint', { months: formatNumber(months, locale) })}
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-s16 py-s24 fs-14 muted">{t('insights.dormantEmpty')}</p>
      ) : (
        <ul>
          {rows.map((row) => (
            <li key={row.id} className="panel-row">
              <div className="grow">
                <p className="fs-14 fw-500 truncate">{row.title}</p>
                <p className="mt-s2 fs-11 muted">
                  {row.lastPaidAt === null
                    ? t('insights.dormantNeverPaid')
                    : t('insights.dormantLastPaid', { date: formatDate(row.lastPaidAt, locale) })}
                </p>
                {row.monthsSinceLastPayment !== null ? (
                  <p className="mt-s2 fs-11 tone-danger">
                    {t('insights.dormantMonths', {
                      count: formatNumber(row.monthsSinceLastPayment, locale)
                    })}
                  </p>
                ) : null}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onOpen(row.id)}>
                {t('common.details')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

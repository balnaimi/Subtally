import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate, formatMoney, formatNumber, type FormatLocale } from '../../lib/format'
import type { ForecastMonth, ForecastResult } from '../../lib/insightsExtra'

/**
 * Rolling month-by-month projection. Purely presentational: the caller computes
 * `ForecastResult` with `forecastNextMonths` and passes it in as a prop.
 */
export function ForecastPanel({
  result,
  primaryCode,
  locale
}: {
  result: ForecastResult
  primaryCode: string
  locale: FormatLocale
}): ReactElement {
  const { t } = useTranslation()
  const hasProjection = result.months.some((month) => month.dueCount > 0 || month.totalPrimary > 0)

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('insights.forecastTitle')}</h2>
          <p className="mt-s2 fs-12 muted">{t('insights.forecastHint')}</p>
        </div>
        <p className="fs-14 fw-600">{formatMoney(result.totalPrimary, primaryCode, locale)}</p>
      </div>

      {!hasProjection ? (
        <p className="px-s16 py-s24 fs-14 muted">{t('insights.forecastEmpty')}</p>
      ) : (
        <div className="stack-s8 p-s12">
          <div className="row row-wrap gap-s12">
            <div className="nested-panel grow">
              <p className="fs-11 fw-600 muted">{t('insights.forecastTotal')}</p>
              <p className="mt-s4 fs-16 fw-600">
                {formatMoney(result.totalPrimary, primaryCode, locale)}
              </p>
              <p className="mt-s2 fs-11 muted">
                {t('insights.forecastMonthsCount', {
                  count: formatNumber(result.dueCount, locale)
                })}
              </p>
            </div>
            {result.peak ? (
              <div className="nested-panel grow">
                <p className="fs-11 fw-600 muted">{t('insights.forecastPeak')}</p>
                <p className="mt-s4 fs-16 fw-600">
                  {formatMoney(result.peak.totalPrimary, primaryCode, locale)}
                </p>
                <p className="mt-s2 fs-11 muted">{monthLabel(result.peak, locale)}</p>
              </div>
            ) : null}
            {result.lightest ? (
              <div className="nested-panel grow">
                <p className="fs-11 fw-600 muted">{t('insights.forecastLightest')}</p>
                <p className="mt-s4 fs-16 fw-600">
                  {formatMoney(result.lightest.totalPrimary, primaryCode, locale)}
                </p>
                <p className="mt-s2 fs-11 muted">{monthLabel(result.lightest, locale)}</p>
              </div>
            ) : null}
          </div>

          <ul className="stack-s4">
            {result.months.map((month) => (
              <li key={month.monthKey} className="row row-between gap-s8 fs-12">
                <span className="muted">{monthLabel(month, locale)}</span>
                <span className="row gap-s8">
                  <span className="fs-11 muted">
                    {t('insights.forecastMonthsCount', {
                      count: formatNumber(month.dueCount, locale)
                    })}
                  </span>
                  <span className="grow-0 fw-500">
                    {formatMoney(month.totalPrimary, primaryCode, locale)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/** Locale-aware month label; never hand-rolled month names. */
function monthLabel(month: ForecastMonth, locale: FormatLocale): string {
  return formatDate(month.isoStart, locale)
}

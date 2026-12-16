import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate, type FormatLocale } from '../../lib/format'
import type { PriceChangeRow } from '../../db/repo'

/**
 * Recorded changes to what accounts cost, newest first.
 *
 * Purely presentational: the caller loads the rows with `loadPriceChanges`. Both
 * sides of each change already exist in the audit trail, so the panel only has to
 * present them — and work out the direction.
 */
export function PriceChangesPanel({
  rows,
  locale,
  onOpen
}: {
  rows: PriceChangeRow[]
  locale: FormatLocale
  onOpen: (id: number) => void
}): ReactElement {
  const { t } = useTranslation()

  /** Percentage change, or null when either side is missing or zero. */
  function percent(row: PriceChangeRow): number | null {
    const before = Number(row.old_value)
    const after = Number(row.new_value)
    if (!Number.isFinite(before) || !Number.isFinite(after) || before === 0) return null
    return ((after - before) / before) * 100
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('insights.priceTitle')}</h2>
          <p className="mt-s2 fs-12 muted">{t('insights.priceHint')}</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-s16 py-s24 fs-14 muted">{t('insights.priceEmpty')}</p>
      ) : (
        <ul>
          {rows.map((row) => {
            const pct = percent(row)
            const up = pct !== null && pct > 0
            return (
              <li key={row.id} className="panel-row">
                <div className="grow">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onOpen(row.subscription_id)}
                  >
                    {row.subscription_title}
                  </button>
                  <p className="mt-s2 fs-12" dir="ltr">
                    {row.old_value ?? '\u2014'} \u2192 {row.new_value ?? '\u2014'} {row.currency_code}
                  </p>
                  <p className="mt-s2 fs-11 muted">{formatDate(row.changed_at, locale)}</p>
                </div>
                {pct !== null ? (
                  <span className={`grow-0 fs-12 fw-500 ${up ? 'tone-danger' : 'tone-success'}`}>
                    {up
                      ? t('insights.priceIncrease', { percent: Math.round(pct) })
                      : t('insights.priceDecrease', { percent: Math.abs(Math.round(pct)) })}
                  </span>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

import { useEffect, useRef, useState, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatMoney, formatNumber, type FormatLocale } from '../../lib/format'
import type { CategoryBudgetRow } from '../../lib/insightsExtra'

/**
 * Per-category monthly caps against what is actually due this month.
 *
 * Progress indicator choice: `global.css` ships `.due-bar` / `.due-bar-fill`,
 * but no existing bar reads a CSS custom property for its fill width, and the
 * available width helpers are fixed buckets (`.w-17`, `.w-25`, `.w-33`,
 * `.w-55p`, `.w-67`). A dynamic fill would therefore need an inline width, so we
 * show the capped percentage as text and switch to `tone-danger` once a
 * category is over its cap.
 */
export function CategoryBudgetPanel({
  rows,
  primaryCode,
  locale,
  onLimitChange
}: {
  rows: CategoryBudgetRow[]
  primaryCode: string
  locale: FormatLocale
  onLimitChange: (categoryId: number, raw: string) => void
}): ReactElement {
  const { t } = useTranslation()
  const hasAnyLimit = rows.some((row) => row.limit !== null)

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('insights.categoryBudgetTitle')}</h2>
          <p className="mt-s2 fs-12 muted">{t('insights.categoryBudgetHint')}</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="px-s16 py-s24 fs-14 muted">{t('insights.categoryBudgetNone')}</p>
      ) : (
        <>
          {!hasAnyLimit ? (
            <p className="px-s16 pt-s12 fs-12 muted">{t('insights.categoryBudgetNone')}</p>
          ) : null}
          <ul>
            {rows.map((row) => (
              <BudgetLimitField
                key={row.categoryId}
                row={row}
                primaryCode={primaryCode}
                locale={locale}
                onLimitChange={onLimitChange}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** One category row with a controlled-with-local-state limit input. */
function BudgetLimitField({
  row,
  primaryCode,
  locale,
  onLimitChange
}: {
  row: CategoryBudgetRow
  primaryCode: string
  locale: FormatLocale
  onLimitChange: (categoryId: number, raw: string) => void
}): ReactElement {
  const { t } = useTranslation()
  const asDraft = (limit: number | null): string => (limit === null ? '' : String(limit))
  const [draft, setDraft] = useState(() => asDraft(row.limit))
  const committed = useRef(asDraft(row.limit))
  const fieldId = `field-category-budget-${row.categoryId}`

  // Re-sync when the stored limit changes (for example after the caller saves).
  useEffect(() => {
    const next = asDraft(row.limit)
    setDraft(next)
    committed.current = next
  }, [row.limit])

  // Commit on blur and on Enter; skip redundant writes when nothing changed.
  function commit(): void {
    if (draft === committed.current) return
    committed.current = draft
    onLimitChange(row.categoryId, draft)
  }

  function cancel(): void {
    const next = asDraft(row.limit)
    setDraft(next)
    committed.current = next
  }

  return (
    <li className="panel-row">
      <div className="grow">
        <p className="fs-14 fw-500 truncate">{row.name}</p>
        <p className="mt-s2 fs-11 muted">
          {t('insights.categoryBudgetDue', {
            amount: formatMoney(row.due, primaryCode, locale)
          })}
        </p>
        {row.limit !== null ? (
          row.over ? (
            <p className="mt-s2 fs-11 tone-danger">
              {t('insights.categoryBudgetOver', {
                amount: formatMoney(row.due - row.limit, primaryCode, locale)
              })}
            </p>
          ) : (
            <p className="mt-s2 fs-11 tone-success">
              {t('insights.categoryBudgetLeft', {
                amount: formatMoney(row.remaining, primaryCode, locale)
              })}
            </p>
          )
        ) : null}
        {row.limit !== null ? (
          <p className={`mt-s2 fs-11 fw-500 ${row.over ? 'tone-danger' : 'muted'}`}>
            {formatNumber(Math.round(row.pct), locale)}%
          </p>
        ) : null}
      </div>

      <div className="min-w-s128">
        <label className="label" htmlFor={fieldId}>
          {t('insights.categoryBudgetLimitLabel')}
        </label>
        <input
          id={fieldId}
          className="input input-sm mt-s4"
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              commit()
            }
          }}
        />
        <div className="row gap-s4 mt-s4">
          <button type="button" className="btn btn-ghost btn-sm" onClick={commit}>
            {t('common.save')}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={cancel}>
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </li>
  )
}

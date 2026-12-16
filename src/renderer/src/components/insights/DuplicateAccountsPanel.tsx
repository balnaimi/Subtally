import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate, formatMoney, formatNumber, type FormatLocale } from '../../lib/format'
import type { DuplicateGroup } from '../../lib/duplicateGroups'

/**
 * Accounts that look like the same subscription, so the user can check whether
 * they are paying for it twice.
 *
 * Purely presentational: the caller builds the groups with `findDuplicateGroups`
 * and decides what `onOpen` does (the account screen is where merging happens).
 */
export function DuplicateAccountsPanel({
  groups,
  primaryCode,
  locale,
  onOpen
}: {
  groups: DuplicateGroup[]
  primaryCode: string
  locale: FormatLocale
  onOpen: (id: number) => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('insights.duplicatesTitle')}</h2>
          <p className="mt-s2 fs-12 muted">{t('insights.duplicatesHint')}</p>
        </div>
      </div>

      {groups.length === 0 ? (
        <p className="px-s16 py-s24 fs-14 muted">{t('insights.duplicatesEmpty')}</p>
      ) : (
        <ul>
          {groups.map((group) => (
            <li key={group.key} className="panel-row">
              <div className="grow">
                <p className="fs-14 fw-500 truncate">
                  {group.rows[0].title}
                  {group.rows[0].accountLabel ? ` — ${group.rows[0].accountLabel}` : ''}
                </p>
                <p className="mt-s2 fs-11 muted">
                  {t('insights.duplicatesAccounts', {
                    count: formatNumber(group.rows.length, locale)
                  })}
                  {group.totalPrimary > 0
                    ? ` • ${formatMoney(group.totalPrimary, primaryCode, locale)}`
                    : ''}
                </p>
                <ul className="mt-s4 stack-s2">
                  {group.rows.map((row) => (
                    <li key={row.id} className="row row-between gap-s8 fs-11 muted">
                      <span className="truncate">
                        {row.title}
                        {row.accountLabel ? ` (${row.accountLabel})` : ''}
                      </span>
                      <span className="row gap-s8 grow-0">
                        <span>{row.nextDueDate ? formatDate(row.nextDueDate, locale) : '—'}</span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onOpen(row.id)}
                        >
                          {t('insights.duplicatesOpen')}
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

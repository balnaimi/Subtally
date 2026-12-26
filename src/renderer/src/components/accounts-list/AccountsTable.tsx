import { useTranslation } from 'react-i18next'
import type { SubscriptionListRow } from '../../db/repo'
import type { FormatLocale } from '../../lib/format'
import { useIncrementalRows } from '../../hooks/useIncrementalRows'
import { AccountRow } from './AccountRow'

/** Rows rendered before the list starts growing on scroll. */
const PAGE_SIZE = 50

export function AccountsTable({
  items,
  primaryCode,
  locale,
  onOpen,
  onConfirmPaid,
  onTogglePin,
  onFilterByTag,
  onFilterByEmail
}: {
  items: SubscriptionListRow[]
  primaryCode: string
  locale: FormatLocale
  onOpen: (id: number) => void
  onConfirmPaid: (e: React.MouseEvent, id: number) => void
  onTogglePin: (id: number, pinned: boolean) => void
  onFilterByTag: (tag: string) => void
  onFilterByEmail: (email: string) => void
}) {
  const { t } = useTranslation()
  const { visible, hasMore, shown, total, loadMore, sentinelRef } =
    useIncrementalRows(items, PAGE_SIZE)

  return (
    <div className="panel">
      <div className="list-row accounts-row upper">
        <span>{t('list.colAccount')}</span>
        <span className="center-text">{t('list.colPayDue')}</span>
        <span className="center-text">{t('list.amountAndApprox', { code: primaryCode })}</span>
        <span className="center-text">{t('list.sort.nextDue')}</span>
        <span className="center-text">{t('list.colStatus')}</span>
        <span aria-hidden />
      </div>
      {visible.map((s) => (
        <AccountRow
          key={s.id}
          s={s}
          primaryCode={primaryCode}
          locale={locale}
          onOpen={onOpen}
          onConfirmPaid={onConfirmPaid}
          onTogglePin={onTogglePin}
          onFilterByTag={onFilterByTag}
          onFilterByEmail={onFilterByEmail}
        />
      ))}
      {hasMore ? (
        <div ref={sentinelRef} className="row row-between gap-s12 p-s12 fs-12 muted">
          <span>{t('list.showingOf', { shown, total })}</span>
          <button
            type="button"
            className="btn btn-secondary min-h-s32 fs-12"
            onClick={loadMore}
            data-testid="list-load-more"
          >
            {t('list.loadMore')}
          </button>
        </div>
      ) : null}
    </div>
  )
}

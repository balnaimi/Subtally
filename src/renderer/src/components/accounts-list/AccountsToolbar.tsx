import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../icons'
import { AccountFilters, type AccountFiltersProps } from './AccountFilters'
import type { StatusChip } from './helpers'

export interface AccountsToolbarProps extends AccountFiltersProps {
  searchRef: RefObject<HTMLInputElement | null>
  filterDetailsRef: RefObject<HTMLDetailsElement | null>
  search: string
  setSearch: (v: string) => void
  statusChip: StatusChip
  setStatusChip: (v: StatusChip) => void
}

export function AccountsToolbar({
  searchRef,
  filterDetailsRef,
  search,
  setSearch,
  statusChip,
  setStatusChip,
  ...filters
}: AccountsToolbarProps) {
  const { t } = useTranslation()

  return (
    <div className="sticky-toolbar">
      <div className="row gap-s8 lg-items-center lg-justify-between">
        <label className="search-box max-w-xl grow">
          <Icon name="search" size={16} />
          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('accounts.searchPlaceholder')}
          />
        </label>
        <div className="row row-wrap gap-s6">
          {(
            [
              ['all', t('list.filterStatusAll')] as const,
              ['dueSoon', t('list.filterStatusDueSoon')] as const,
              ['overdue', t('list.filterStatusOverdue')] as const
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip px-s10 py-s4 ${statusChip === id ? 'chip-active' : 'chip-idle'}`}
              onClick={() => setStatusChip(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <details ref={filterDetailsRef} className="card overflow-hidden p-s0">
        <summary className="cursor-pointer list-plain px-s12 py-s8 fs-12 fw-500 no-marker">
          {t('list.filtersToggle')}
        </summary>
        <AccountFilters {...filters} />
      </details>
    </div>
  )
}

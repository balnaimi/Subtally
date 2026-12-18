import { useTranslation } from 'react-i18next'
import type { AppCurrency } from '../../db/repo'
import type { RecordKindFilter } from '../../lib/subscriptionKind'
import type { PlatformType } from '../../types'
import type { SortKey } from './helpers'

export interface AccountFiltersProps {
  emails: { email: string; count: number }[]
  emailFilter: string
  setEmailFilter: (v: string) => void
  holders: { holder: string; count: number }[]
  holderFilter: string
  setHolderFilter: (v: string) => void
  categories: { id: number; name: string }[]
  catFilter: string
  setCatFilter: (v: string) => void
  tagOptions: { id: number; name: string }[]
  tagFilter: string
  setTagFilter: (v: string) => void
  currencyOptions: AppCurrency[]
  curFilter: string
  setCurFilter: (v: string) => void
  platformFilter: '' | PlatformType
  setPlatformFilter: (v: '' | PlatformType) => void
  recordKind: RecordKindFilter
  setRecordKind: (v: RecordKindFilter) => void
  sortKey: SortKey
  setSortKey: (v: SortKey) => void
  sortDir: 'asc' | 'desc'
  setSortDir: (v: 'asc' | 'desc') => void
}

export function AccountFilters({
  emails,
  emailFilter,
  setEmailFilter,
  holders,
  holderFilter,
  setHolderFilter,
  categories,
  catFilter,
  setCatFilter,
  tagOptions,
  tagFilter,
  setTagFilter,
  currencyOptions,
  curFilter,
  setCurFilter,
  platformFilter,
  setPlatformFilter,
  recordKind,
  setRecordKind,
  sortKey,
  setSortKey,
  sortDir,
  setSortDir
}: AccountFiltersProps) {
  const { t } = useTranslation()

  return (
    <div className="grid gap-s8 bordered-t bordered px-s12 py-s8 grid-cols-2 lg-grid-4">
      <div>
        <label className="label" htmlFor="list-email-filter">
          {t('accounts.filterByEmail')}
        </label>
        <select
          id="list-email-filter"
          className="filter-select"
          value={emailFilter}
          onChange={(e) => setEmailFilter(e.target.value)}
        >
          <option value="">{t('accounts.allEmails')}</option>
          {emails.map((row) => (
            <option key={row.email} value={row.email}>
              {row.email} ({row.count})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="list-holder-filter">
          {t('accounts.filterByHolder')}
        </label>
        <select
          id="list-holder-filter"
          className="filter-select"
          value={holderFilter}
          onChange={(e) => setHolderFilter(e.target.value)}
        >
          <option value="">{t('accounts.allHolders')}</option>
          {holders.map((row) => (
            <option key={row.holder} value={row.holder}>
              {row.holder} ({row.count})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="list-filter-category">
          {t('list.filterCategory')}
        </label>
        <select
          id="list-filter-category"
          className="filter-select"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="">{t('common.all')}</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="list-filter-tag">
          {t('list.filterTag')}
        </label>
        <select
          id="list-filter-tag"
          className="filter-select"
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
        >
          <option value="">{t('common.all')}</option>
          {tagOptions.map((tag) => (
            <option key={tag.id} value={tag.name}>
              {tag.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="list-filter-currency">
          {t('list.filterCurrency')}
        </label>
        <select
          id="list-filter-currency"
          className="filter-select"
          value={curFilter}
          onChange={(e) => setCurFilter(e.target.value)}
        >
          <option value="">{t('common.all')}</option>
          {currencyOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code}
            </option>
          ))}
        </select>
      </div>
      <div>
        <span className="label">{t('accounts.filterPlatform')}</span>
        <div className="mt-s4 row row-wrap gap-s6">
          {(
            [
              ['', t('accounts.filterPlatformAll')] as const,
              ['website', t('platform.website')] as const,
              ['app', t('platform.app')] as const,
              ['both', t('platform.both')] as const
            ] as const
          ).map(([id, label]) => (
            <button
              key={id || 'all'}
              type="button"
              className={`chip ${platformFilter === id ? 'chip-active' : 'chip-idle'}`}
              onClick={() => setPlatformFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="label">{t('list.recordKind')}</span>
        <div className="mt-s4 row row-wrap gap-s6">
          {(
            [
              ['all', t('list.recordKindAll')] as const,
              ['paid', t('list.recordKindPaid')] as const,
              ['free', t('list.recordKindFree')] as const
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip ${recordKind === id ? 'chip-active' : 'chip-idle'}`}
              onClick={() => setRecordKind(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="list-sort-key">
          {t('list.sortBy')}
        </label>
        <select
          id="list-sort-key"
          className="filter-select"
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
        >
          <option value="next_due">{t('list.sort.nextDue')}</option>
          <option value="title">{t('list.sort.title')}</option>
          <option value="category">{t('list.sort.category')}</option>
          <option value="amount">{t('list.sort.amount')}</option>
          <option value="primary">{t('list.sort.primary')}</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="list-sort-dir">
          {t('list.sortDirectionShort')}
        </label>
        <select
          id="list-sort-dir"
          className="filter-select"
          value={sortDir}
          onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')}
        >
          <option value="asc">{t('list.sort.asc')}</option>
          <option value="desc">{t('list.sort.desc')}</option>
        </select>
      </div>
    </div>
  )
}

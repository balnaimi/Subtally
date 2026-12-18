import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  confirmSubscriptionPaid,
  countIncompleteAccounts,
  loadAllAccountEmails,
  loadAllAccountHolders,
  loadDistinctSubscriptionCurrencies,
  loadSubscriptions,
  loadCategories,
  loadTags,
  getPrimaryCurrencyCode,
  setSubscriptionPinned,
  type AppCurrency,
  type SubscriptionListRow
} from '../db/repo'
import { formatUiError } from '../lib/uiErrors'
import { useFxManager } from '../hooks/useFx'
import { CancelledAccountsTab } from '../components/CancelledAccountsTab'
import { TrashTab } from '../components/TrashTab'
import { computeDueProgress, dueProgressTone } from '../lib/dueProgress'
import { toFormatLocale } from '../lib/format'
import { isFreeAccount, type RecordKindFilter } from '../lib/subscriptionKind'
import type { PlatformType } from '../types'
import { AccountsHeader } from '../components/accounts-list/AccountsHeader'
import { AccountsTable } from '../components/accounts-list/AccountsTable'
import { AccountsToolbar } from '../components/accounts-list/AccountsToolbar'
import { ListSummaryBar } from '../components/accounts-list/ListSummaryBar'
import {
  progressInput,
  sortSubscriptionRows,
  summarizeList,
  type PageTab,
  type SortKey,
  type StatusChip
} from '../components/accounts-list/helpers'

/** Unified accounts list with due progress bar. */
export function SubscriptionsListPage() {
  const { t, i18n } = useTranslation()
  const collatorLocale = i18n.language === 'en' ? 'en' : 'ar'
  const locale = toFormatLocale(i18n.language)
  const nav = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const pageTab: PageTab =
    searchParams.get('tab') === 'deleted'
      ? 'deleted'
      : searchParams.get('tab') === 'trash'
        ? 'trash'
        : 'active'

  const searchRef = useRef<HTMLInputElement>(null)
  const filterDetailsRef = useRef<HTMLDetailsElement>(null)
  const [items, setItems] = useState<SubscriptionListRow[]>([])
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([])
  const [tagOptions, setTagOptions] = useState<{ id: number; name: string }[]>([])
  const [currencyOptions, setCurrencyOptions] = useState<AppCurrency[]>([])
  const [emails, setEmails] = useState<{ email: string; count: number }[]>([])
  const [holders, setHolders] = useState<{ holder: string; count: number }[]>([])
  const [primaryCode, setPrimaryCode] = useState('QAR')
  const [catFilter, setCatFilter] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [curFilter, setCurFilter] = useState('')
  const [emailFilter, setEmailFilter] = useState('')
  const [holderFilter, setHolderFilter] = useState('')
  const [dueSoon, setDueSoon] = useState(false)
  const [recordKind, setRecordKind] = useState<RecordKindFilter>('all')
  const [platformFilter, setPlatformFilter] = useState<'' | PlatformType>('')
  const [incompleteOnly, setIncompleteOnly] = useState(false)
  const [incompleteCount, setIncompleteCount] = useState(0)
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [sortKey, setSortKey] = useState<SortKey>('next_due')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [statusChip, setStatusChip] = useState<StatusChip>('all')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const { hydrate } = useFxManager()
  // Sequence guard: `useDeferredValue` is not a debounce, so two reloads can be in
  // flight at once and a late response would overwrite newer rows.
  const reloadSeq = useRef(0)

  const reload = useCallback(async () => {
    if (pageTab !== 'active') return
    const seq = ++reloadSeq.current
    setLoading(true)
    try {
      const q = deferredSearch.trim()
      const [list, cats, tags, curs, prim, mailRows, holderRows, incompleteN] = await Promise.all([
        loadSubscriptions({
          categoryId: catFilter ? parseInt(catFilter, 10) : undefined,
          tagName: tagFilter || undefined,
          currency: curFilter || undefined,
          dueWithinDays: dueSoon ? 30 : undefined,
          recordKind,
          platformType: platformFilter || undefined,
          incompleteOnly: incompleteOnly || undefined,
          search: q || undefined
        }),
        loadCategories(),
        loadTags(),
        loadDistinctSubscriptionCurrencies().then((codes) =>
          codes.map((code, i) => ({ code, sort_order: i }))
        ),
        getPrimaryCurrencyCode(),
        loadAllAccountEmails(),
        loadAllAccountHolders(),
        countIncompleteAccounts()
      ])
      if (seq !== reloadSeq.current) return // a newer reload already landed
      setLoadError(null)
      setItems(list)
      setCategories(cats)
      setTagOptions(tags)
      setCurrencyOptions(curs)
      setPrimaryCode(prim)
      setEmails(mailRows)
      setHolders(holderRows)
      setIncompleteCount(incompleteN)
    } catch (e) {
      if (seq === reloadSeq.current) setLoadError(formatUiError(t, e))
    } finally {
      if (seq === reloadSeq.current) setLoading(false)
    }
  }, [
    catFilter,
    tagFilter,
    curFilter,
    dueSoon,
    recordKind,
    platformFilter,
    incompleteOnly,
    deferredSearch,
    pageTab,
    t
  ])

  async function togglePin(id: number, pinned: boolean) {
    await setSubscriptionPinned(id, !pinned)
    void reload()
  }

  const sortedItems = useMemo(
    () => sortSubscriptionRows(items, sortKey, sortDir, collatorLocale),
    [items, sortKey, sortDir, collatorLocale]
  )

  const filtersActive =
    Boolean(search.trim()) ||
    Boolean(catFilter) ||
    Boolean(tagFilter) ||
    Boolean(curFilter) ||
    Boolean(emailFilter) ||
    Boolean(holderFilter) ||
    dueSoon ||
    incompleteOnly ||
    recordKind !== 'all' ||
    statusChip !== 'all' ||
    platformFilter !== ''

  const displayedItems = useMemo(() => {
    let out = sortedItems
    const emailNeedle = emailFilter.trim().toLowerCase()
    if (emailNeedle) {
      out = out.filter((s) => (s.account_label ?? '').trim().toLowerCase() === emailNeedle)
    }
    const holderNeedle = holderFilter.trim().toLowerCase()
    if (holderNeedle) {
      out = out.filter((s) => (s.holder ?? '').trim().toLowerCase() === holderNeedle)
    }
    return out
  }, [sortedItems, emailFilter, holderFilter])

  const visibleItems = useMemo(() => {
    if (statusChip !== 'overdue') return displayedItems
    return displayedItems.filter((s) => {
      if (isFreeAccount(s) || !s.next_due_date) return false
      const prog = computeDueProgress(progressInput(s))
      if (!prog) return false
      const tone = dueProgressTone(prog)
      return tone === 'overdue' || tone === 'due'
    })
  }, [displayedItems, statusChip])

  const listSummary = useMemo(() => summarizeList(visibleItems), [visibleItems])

  useEffect(() => {
    setDueSoon(statusChip === 'dueSoon')
  }, [statusChip])

  // The list is reachable with a filter already applied, e.g. from a reminder
  // notification (`/accounts?status=dueSoon`).
  useEffect(() => {
    const wanted = searchParams.get('status')
    if (wanted === 'dueSoon' || wanted === 'overdue' || wanted === 'all') setStatusChip(wanted)
  }, [searchParams])

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  useEffect(() => {
    void reload()
  }, [reload])

  async function onConfirmPaid(e: React.MouseEvent, id: number) {
    e.stopPropagation()
    try {
      await confirmSubscriptionPaid(id)
      void reload()
    } catch (err) {
      const detail = formatUiError(t, err)
      try {
        await window.api.showNotification({
          title: t('home.markPaidErrorTitle'),
          body: `${t('home.markPaidErrorBody')} ${detail}`
        })
      } catch {
        /* ignore */
      }
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) return
      e.preventDefault()
      if (filterDetailsRef.current) filterDetailsRef.current.open = true
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function setPageTab(tab: PageTab) {
    if (tab === 'trash' || tab === 'deleted') {
      setSearchParams({ tab }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  function filterByTag(tag: string) {
    setTagFilter(tag)
    if (filterDetailsRef.current) filterDetailsRef.current.open = true
  }

  function filterByEmail(email: string) {
    setEmailFilter(email)
    if (filterDetailsRef.current) filterDetailsRef.current.open = true
  }

  return (
    <div className="stack-s16">
      <AccountsHeader pageTab={pageTab} onSetTab={setPageTab} />

      {pageTab === 'deleted' ? (
        <div className="stack-s12">
          <p className="fs-14 muted">{t('cancelled.subtitle')}</p>
          <CancelledAccountsTab />
        </div>
      ) : pageTab === 'trash' ? (
        <TrashTab />
      ) : (
        <>
          {incompleteCount > 0 ? (
            <div className="callout-muted row row-wrap row-between gap-s8 fs-14">
              <p>{t('accounts.incompleteBanner', { count: incompleteCount })}</p>
              <button
                type="button"
                className={`chip ${incompleteOnly ? 'chip-active' : 'chip-idle'}`}
                onClick={() => setIncompleteOnly((v) => !v)}
              >
                {t('accounts.incompleteFilter')}
              </button>
            </div>
          ) : null}

          <AccountsToolbar
            searchRef={searchRef}
            filterDetailsRef={filterDetailsRef}
            search={search}
            setSearch={setSearch}
            statusChip={statusChip}
            setStatusChip={setStatusChip}
            emails={emails}
            emailFilter={emailFilter}
            setEmailFilter={setEmailFilter}
            holders={holders}
            holderFilter={holderFilter}
            setHolderFilter={setHolderFilter}
            categories={categories}
            catFilter={catFilter}
            setCatFilter={setCatFilter}
            tagOptions={tagOptions}
            tagFilter={tagFilter}
            setTagFilter={setTagFilter}
            currencyOptions={currencyOptions}
            curFilter={curFilter}
            setCurFilter={setCurFilter}
            platformFilter={platformFilter}
            setPlatformFilter={setPlatformFilter}
            recordKind={recordKind}
            setRecordKind={setRecordKind}
            sortKey={sortKey}
            setSortKey={setSortKey}
            sortDir={sortDir}
            setSortDir={setSortDir}
          />

          {loadError ? (
            <p className="alert" role="alert">
              {loadError}
            </p>
          ) : null}

          {loading ? (
            <p className="muted">{t('common.loading')}</p>
          ) : visibleItems.length === 0 ? (
            <p className="muted">
              {/* Search and filters are applied in SQL, so an empty result list only
                  means "nothing stored" when no filter is active. */}
              {filtersActive ? t('accounts.noSearchResults') : t('accounts.empty')}
            </p>
          ) : (
            <AccountsTable
              items={visibleItems}
              primaryCode={primaryCode}
              locale={locale}
              onOpen={(id) => nav(`/sub/${id}`)}
              onConfirmPaid={onConfirmPaid}
              onTogglePin={togglePin}
              onFilterByTag={filterByTag}
              onFilterByEmail={filterByEmail}
            />
          )}

          {pageTab === 'active' && !loading && visibleItems.length > 0 ? (
            <ListSummaryBar
              active={listSummary.active}
              dueSoonCount={listSummary.dueSoonCount}
              overdueCount={listSummary.overdueCount}
            />
          ) : null}
        </>
      )}
    </div>
  )
}

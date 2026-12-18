import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { arSA, enUS } from 'date-fns/locale'
import { toFormatLocale } from '../lib/format'
import { toLocalIsoDate } from '../../../shared/date'
import { isoCalendarMonthBounds } from '../lib/cashflowProjection'
import {
  DEFAULT_DORMANT_MONTHS,
  computeCategoryBudgets,
  findDormantSubscriptions,
  forecastNextMonths,
  type DormantSub
} from '../lib/insightsExtra'
import { ForecastPanel } from '../components/insights/ForecastPanel'
import { DuplicateAccountsPanel } from '../components/insights/DuplicateAccountsPanel'
import { PriceChangesPanel } from '../components/insights/PriceChangesPanel'
import { findDuplicateGroups } from '../lib/duplicateGroups'
import { DormantPanel } from '../components/insights/DormantPanel'
import { CategoryBudgetPanel } from '../components/insights/CategoryBudgetPanel'
import { SummaryTab } from '../components/insights/SummaryTab'
import { CalendarTab } from '../components/insights/CalendarTab'
import { HistoryTab } from '../components/insights/HistoryTab'
import { YearSummaryTab } from '../components/insights/YearSummaryTab'
import { useInsightsData } from '../components/insights/useInsightsData'
import {
  chipClass,
  type CalMode,
  type HistFilter,
  type HistSort,
  type MainTab
} from '../components/insights/helpers'

export function InsightsPage() {
  const { t, i18n } = useTranslation()
  const nav = useNavigate()
  const dateLocale = i18n.language === 'en' ? enUS : arSA
  const locale = toFormatLocale(i18n.language)
  const [tab, setTab] = useState<MainTab>('summary')
  const [calMode, setCalMode] = useState<CalMode>('year')
  const [calYear, setCalYear] = useState(() => new Date().getFullYear())
  const [calMonth0, setCalMonth0] = useState(() => new Date().getMonth())
  const [histFilter, setHistFilter] = useState<HistFilter>('month')
  const [histMonth, setHistMonth] = useState('')
  const [histSubId, setHistSubId] = useState<number | ''>('')
  const [histSort, setHistSort] = useState<HistSort>('desc')
  const {
    summary,
    subs,
    lastPayments,
    priceChanges,
    categories,
    categoryLimits,
    saveCategoryLimit,
    primaryCode,
    histYears,
    histMonths,
    histPayments,
    busy,
    msg,
    recalcFxSnapshots
  } = useInsightsData(tab)

  const uiLanguage = i18n.language === 'en' ? 'en' : 'ar'

  // All three analytics panels derive from the same cashflow rows and the
  // current calendar month, so they are computed once per data load.
  const today = toLocalIsoDate()
  const forecast = useMemo(() => forecastNextMonths(subs, today, 12), [subs, today])
  // Same similarity rule the merge screen uses, applied across every account so a
  // duplicate is visible without having to open one of the two.
  const duplicateGroups = useMemo(() => findDuplicateGroups(subs), [subs])
  const dormant = useMemo(
    () =>
      findDormantSubscriptions(subs as DormantSub[], lastPayments, {
        minMonths: DEFAULT_DORMANT_MONTHS,
        today
      }),
    [subs, lastPayments, today]
  )
  const monthBounds = useMemo(() => {
    const now = new Date()
    return isoCalendarMonthBounds(now.getFullYear(), now.getMonth())
  }, [])
  const budgetRows = useMemo(
    () =>
      computeCategoryBudgets(subs, categories, categoryLimits, monthBounds.start, monthBounds.end),
    [subs, categories, categoryLimits, monthBounds]
  )

  return (
    <div className="stack">
      <header>
        <h1 className="page-title">{t('insights.title')}</h1>
        <p className="page-subtitle">{t('insights.subtitle')}</p>
      </header>

      <div className="row row-wrap gap-s6">
        {(
          [
            ['summary', t('insights.tabSummary')] as const,
            ['calendar', t('insights.tabCalendar')] as const,
            ['history', t('insights.tabHistory')] as const,
            ['year', t('insights.tabYear')] as const
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={chipClass(tab === id)}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'summary' ? (
        <>
          <SummaryTab
            summary={summary}
            primaryCode={primaryCode}
            locale={locale}
            busy={busy}
            msg={msg}
            onRefresh={() => void recalcFxSnapshots()}
          />

          <ForecastPanel result={forecast} primaryCode={primaryCode} locale={locale} />

          <DuplicateAccountsPanel
            groups={duplicateGroups}
            primaryCode={primaryCode}
            locale={locale}
            onOpen={(id) => nav(`/sub/${id}`)}
          />

          <DormantPanel
            rows={dormant}
            primaryCode={primaryCode}
            locale={locale}
            months={DEFAULT_DORMANT_MONTHS}
            onOpen={(id) => nav(`/sub/${id}`)}
          />

          <PriceChangesPanel
            rows={priceChanges}
            locale={locale}
            onOpen={(id) => nav(`/sub/${id}`)}
          />

          <CategoryBudgetPanel
            rows={budgetRows}
            primaryCode={primaryCode}
            locale={locale}
            onLimitChange={(categoryId, raw) => void saveCategoryLimit(categoryId, raw)}
          />
        </>
      ) : null}

      {tab === 'calendar' ? (
        <CalendarTab
          subs={subs}
          primaryCode={primaryCode}
          locale={locale}
          dateLocale={dateLocale}
          calMode={calMode}
          calYear={calYear}
          calMonth0={calMonth0}
          setCalMode={setCalMode}
          setCalMonth0={setCalMonth0}
          setCalYear={setCalYear}
        />
      ) : null}

      {tab === 'history' ? (
        <HistoryTab
          histPayments={histPayments}
          histYears={histYears}
          histMonths={histMonths}
          primaryCode={primaryCode}
          locale={locale}
          dateLocale={dateLocale}
          uiLanguage={uiLanguage}
          histFilter={histFilter}
          setHistFilter={setHistFilter}
          histMonth={histMonth}
          setHistMonth={setHistMonth}
          histSubId={histSubId}
          setHistSubId={setHistSubId}
          histSort={histSort}
          setHistSort={setHistSort}
        />
      ) : null}

      {tab === 'year' ? (
        <YearSummaryTab
          years={histYears}
          primaryCode={primaryCode}
          locale={locale}
          dateLocale={dateLocale}
        />
      ) : null}
    </div>
  )
}

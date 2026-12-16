import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { formatUiError } from '../lib/uiErrors'
import {
  confirmSubscriptionPaid,
  getSetting,
  loadAccountTitlesByCreditCard,
  loadHomePaymentMethodsStats,
  loadPinnedSubscriptions,
  loadSubscriptions,
  loadSubscriptionsDueSoon,
  loadSubscriptionsNeedingAttention,
  loadSubscriptionsRecent,
  loadSubscriptionsTrialEnding,
  MONTHLY_BUDGET_LIMIT_KEY,
  statsSummary,
  type HomeCardStat,
  type SubscriptionListRow
} from '../db/repo'
import { StatsGridSkeleton } from '../components/LoadingSkeleton'
import { BudgetBanner } from '../components/BudgetBanner'
import { HomeAttentionPanel, type ExpiringCardRow } from '../components/HomeAttentionPanel'
import { HomePinnedAccountsPanel } from '../components/HomePinnedAccountsPanel'
import { HomeRecentAccountsPanel } from '../components/HomeRecentAccountsPanel'
import { HomeCashflowCompact } from '../components/HomeCashflowCompact'
import { HomePaymentsSnapshot } from '../components/HomePaymentsSnapshot'
import { computeBudgetStatus } from '../lib/budget'
import {
  cardExpiryProgress,
  computeDueProgress,
  dueProgressTone,
  type DueProgressInput
} from '../lib/dueProgress'
import { Icon } from '../icons'
import { SUBTALLY_MARK_SRC } from '../lib/publicAssets'
import { formatMoney, formatNumber, toFormatLocale } from '../lib/format'

function progressInput(s: SubscriptionListRow): DueProgressInput {
  return {
    next_due_date: s.next_due_date,
    start_date: s.start_date,
    billing_model: s.billing_model,
    interval_unit: s.interval_unit,
    interval_months: s.interval_months,
    interval_count: Math.max(1, s.interval_count ?? 1)
  }
}

function isDueSoonSub(s: SubscriptionListRow, excludeIds: Set<number>): boolean {
  if (excludeIds.has(s.id) || !s.next_due_date) return false
  const prog = computeDueProgress(progressInput(s))
  if (!prog || prog.isOverdue || prog.daysUntilDue <= 0) return false
  const tone = dueProgressTone(prog)
  return prog.daysUntilDue <= 14 && tone !== 'safe'
}

function pickExpiringCards(cards: HomeCardStat[]): HomeCardStat[] {
  return cards.filter((c) => {
    const xp = cardExpiryProgress(c.exp_month, c.exp_year)
    return xp.monthsLeft >= 0 && xp.monthsLeft <= 3
  })
}

export function HomePage() {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof statsSummary>> | null>(null)
  const [paymentStats, setPaymentStats] = useState<Awaited<
    ReturnType<typeof loadHomePaymentMethodsStats>
  > | null>(null)
  const [dueToday, setDueToday] = useState<SubscriptionListRow[]>([])
  const [dueSoonPool, setDueSoonPool] = useState<SubscriptionListRow[]>([])
  const [recentAccounts, setRecentAccounts] = useState<SubscriptionListRow[]>([])
  const [pinnedAccounts, setPinnedAccounts] = useState<SubscriptionListRow[]>([])
  const [trialEnding, setTrialEnding] = useState<SubscriptionListRow[]>([])
  const [expiringCardsDetailed, setExpiringCardsDetailed] = useState<ExpiringCardRow[]>([])
  const [activeCount, setActiveCount] = useState(0)
  const [budgetLimitRaw, setBudgetLimitRaw] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const [sum, pay, today, soon, budgetRaw, active, recent, pinned, trials] = await Promise.all([
        statsSummary(),
        loadHomePaymentMethodsStats(),
        loadSubscriptionsNeedingAttention(),
        loadSubscriptionsDueSoon(24),
        getSetting(MONTHLY_BUDGET_LIMIT_KEY),
        loadSubscriptions({}),
        loadSubscriptionsRecent(6),
        loadPinnedSubscriptions(8),
        loadSubscriptionsTrialEnding(7)
      ])
      setSummary(sum)
      setPaymentStats(pay)
      setDueToday(today)
      setDueSoonPool(soon)
      setBudgetLimitRaw(budgetRaw)
      setActiveCount(active.length)
      setRecentAccounts(recent)
      setPinnedAccounts(pinned)
      setTrialEnding(trials)
      const expiring = pickExpiringCards(pay.cards)
      const withLinked = await Promise.all(
        expiring.map(async (c) => ({
          ...c,
          linkedAccounts: await loadAccountTitlesByCreditCard(c.id)
        }))
      )
      setExpiringCardsDetailed(withLinked)
    } finally {
      setLoading(false)
    }
  }, [])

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

  const primary = summary?.primaryCode ?? paymentStats?.primaryCode ?? 'QAR'
  const budgetStatus = summary
    ? computeBudgetStatus(summary.currentMonth.totalPrimary, budgetLimitRaw)
    : null

  const dueTodayIds = useMemo(() => new Set(dueToday.map((s) => s.id)), [dueToday])
  const dueSoon = useMemo(
    () => dueSoonPool.filter((s) => isDueSoonSub(s, dueTodayIds)).slice(0, 8),
    [dueSoonPool, dueTodayIds]
  )
  const expiringCards = expiringCardsDetailed

  return (
    <div className="stack">
      <header className="home-hero">
        <div className="home-hero-copy">
          <p className="eyebrow">{t('home.title')}</p>
          <h1 className="home-hero-title">{t('app.tagline')}</h1>
          <p className="page-subtitle">{t('home.welcomeHint')}</p>
          <div className="home-hero-actions">
            <Link to="/new" className="btn btn-accent no-underline">
              <Icon name="plus" size={16} />
              {t('home.addAccount')}
            </Link>
            <Link to="/accounts" className="btn btn-ghost no-underline">
              {t('home.viewAccounts')}
            </Link>
          </div>
        </div>
        <img className="home-hero-mark" src={SUBTALLY_MARK_SRC} alt="" decoding="async" />
      </header>

      {loading || !summary ? (
        <StatsGridSkeleton />
      ) : (
        <div className="stat-grid">
          <article className="stat-card stat-card-compact">
            <p className="stat-label">{t('home.statActive')}</p>
            <p className="stat-value">{formatNumber(activeCount, locale)}</p>
          </article>
          <article className="stat-card stat-card-compact">
            <p className="stat-label">{t('home.statDueMonth')}</p>
            <p className="stat-value">{formatNumber(summary.currentMonth.dueCount, locale)}</p>
            <p className="mt-s2 fs-11 muted">
              {formatMoney(summary.currentMonth.totalPrimary, primary, locale)}
            </p>
          </article>
          <article className="stat-card stat-card-compact">
            <p className="stat-label">{t('home.statDue30')}</p>
            <p className="stat-value">{formatNumber(summary.due30Projected.dueCount, locale)}</p>
            <p className="mt-s2 fs-11 muted">
              {formatMoney(summary.due30Projected.totalPrimary, primary, locale)}
            </p>
          </article>
          <article className="stat-card stat-card-compact">
            <p className="stat-label">{t('stats.recurringAccounts')}</p>
            <p className="stat-value">{formatNumber(summary.recurringCount, locale)}</p>
            <p className="mt-s2 fs-11 muted">{t('stats.recurringAccountsHint')}</p>
          </article>
        </div>
      )}

      <div className="grid-2">
        <div className="stack-s16">
          {loading ? (
            <StatsGridSkeleton />
          ) : (
            <HomeAttentionPanel
              dueToday={dueToday}
              dueSoon={dueSoon}
              trialEnding={trialEnding}
              expiringCards={expiringCards}
              onMarkPaid={(e, id) => void onConfirmPaid(e, id)}
            />
          )}

          {loading ? <StatsGridSkeleton /> : <HomePinnedAccountsPanel accounts={pinnedAccounts} />}

          {loading ? <StatsGridSkeleton /> : <HomeRecentAccountsPanel accounts={recentAccounts} />}

          {budgetStatus?.enabled ? (
            <BudgetBanner status={budgetStatus} primaryCode={primary} compact />
          ) : null}
        </div>

        <div className="stack-s16">
          {loading || !summary ? (
            <StatsGridSkeleton />
          ) : (
            <HomeCashflowCompact summary={summary} primaryCode={primary} />
          )}

          {loading || !paymentStats ? (
            <StatsGridSkeleton />
          ) : (
            <HomePaymentsSnapshot
              primaryCode={paymentStats.primaryCode}
              wallets={paymentStats.wallets}
              cards={paymentStats.cards}
              recentPayments={paymentStats.recentPayments}
            />
          )}
        </div>
      </div>
    </div>
  )
}

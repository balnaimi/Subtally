/**
 * Extra read-only analytics for the insights page: a rolling monthly forecast,
 * dormant (possibly unused) accounts, and per-category monthly caps.
 *
 * Pure functions only: no React, no database, no side effects. Billing-cycle
 * maths is delegated to `cashflowProjection` and budget parsing to `budget` so
 * there is a single source of truth for both.
 */

import {
  countAndSumCashflowInRange,
  isoCalendarMonthBounds,
  listDueDatesInInclusiveRange,
  type CashflowSub
} from './cashflowProjection'
import { parseBudgetLimit } from './budget'

/* -------------------------------------------------------------------------- */
/* Forecast                                                                   */
/* -------------------------------------------------------------------------- */

export interface ForecastMonth {
  /** `YYYY-MM` — stable key for lists. */
  monthKey: string
  /** First day of that month, `YYYY-MM-DD`. */
  isoStart: string
  totalPrimary: number
  dueCount: number
}

export interface ForecastResult {
  months: ForecastMonth[]
  totalPrimary: number
  dueCount: number
  /** Highest-total month; null when nothing is projected. */
  peak: ForecastMonth | null
  /** Lowest-total month with at least one due date; null when nothing is projected. */
  lightest: ForecastMonth | null
}

const MIN_FORECAST_MONTHS = 1
const MAX_FORECAST_MONTHS = 36

interface YearMonth {
  year: number
  /** Zero-based month index (0 = January). */
  monthIndex0: number
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** Parse the leading `YYYY-MM` of an ISO calendar day; null when malformed. */
function parseYearMonth(day: string | null | undefined): YearMonth | null {
  const match = /^(\d{4})-(\d{2})/.exec((day ?? '').trim())
  if (!match) return null
  const year = Number(match[1])
  const monthIndex0 = Number(match[2]) - 1
  if (!Number.isFinite(year) || monthIndex0 < 0 || monthIndex0 > 11) return null
  return { year, monthIndex0 }
}

/** Whole calendar months from `from` to `to` (negative when `to` precedes `from`). */
function monthDifference(from: YearMonth, to: YearMonth): number {
  return (to.year - from.year) * 12 + (to.monthIndex0 - from.monthIndex0)
}

/** Clamp a possibly non-finite month count into an integer range. */
function clampMonths(value: number, min: number, max: number, fallback: number): number {
  const base = Number.isFinite(value) ? Math.trunc(value) : fallback
  return Math.min(max, Math.max(min, base))
}

/**
 * Rolling projection for the next `months` calendar months starting at `fromDay`
 * (inclusive). Built on `listDueDatesInInclusiveRange`.
 */
export function forecastNextMonths(
  subs: CashflowSub[],
  fromDay: string,
  months: number
): ForecastResult {
  const start = parseYearMonth(fromDay)
  if (!start) {
    return { months: [], totalPrimary: 0, dueCount: 0, peak: null, lightest: null }
  }

  const count = clampMonths(months, MIN_FORECAST_MONTHS, MAX_FORECAST_MONTHS, 1)
  const list: ForecastMonth[] = []

  for (let i = 0; i < count; i += 1) {
    const abs = start.monthIndex0 + i
    const year = start.year + Math.floor(abs / 12)
    const monthIndex0 = abs % 12
    const bounds = isoCalendarMonthBounds(year, monthIndex0)
    const { totalPrimary, dueCount } = countAndSumCashflowInRange(subs, bounds.start, bounds.end)
    list.push({
      monthKey: `${year}-${pad2(monthIndex0 + 1)}`,
      isoStart: bounds.start,
      totalPrimary,
      dueCount
    })
  }

  let totalPrimary = 0
  let dueCount = 0
  let peak: ForecastMonth | null = null
  let lightest: ForecastMonth | null = null
  let hasProjection = false

  for (const month of list) {
    totalPrimary += month.totalPrimary
    dueCount += month.dueCount
    if (month.totalPrimary > 0) {
      hasProjection = true
      if (lightest === null || month.totalPrimary < lightest.totalPrimary) lightest = month
    }
    // First month wins ties because later equal totals never replace the peak.
    if (peak === null || month.totalPrimary > peak.totalPrimary) peak = month
  }

  if (!hasProjection) {
    return { months: list, totalPrimary, dueCount, peak: null, lightest: null }
  }

  return { months: list, totalPrimary, dueCount, peak, lightest }
}

/* -------------------------------------------------------------------------- */
/* Dormant accounts                                                           */
/* -------------------------------------------------------------------------- */

export interface DormantOptions {
  /** Minimum months without a payment to count as dormant. Clamped 1..60. */
  minMonths?: number
  /** "Today" as `YYYY-MM-DD`; injected so tests are deterministic. */
  today: string
}

export interface DormantRow {
  id: number
  title: string
  /** Whole months since the last payment; null when there is no payment at all. */
  monthsSinceLastPayment: number | null
  lastPaidAt: string | null
  /** True when the account has never recorded a payment. */
  neverPaid: boolean
}

/** Subscription shape the dormant scan needs on top of the cashflow projection. */
export type DormantSub = CashflowSub & {
  id: number
  title: string
  auto_renew?: number
}

const MIN_DORMANT_MONTHS = 1
const MAX_DORMANT_MONTHS = 60
/** Fallback threshold when the caller does not supply `minMonths`. */
export const DEFAULT_DORMANT_MONTHS = 6

/** Clamp a caller-supplied dormant threshold into 1..60 (default 6). */
export function clampDormantMonths(value: number | undefined): number {
  return clampMonths(
    value ?? DEFAULT_DORMANT_MONTHS,
    MIN_DORMANT_MONTHS,
    MAX_DORMANT_MONTHS,
    DEFAULT_DORMANT_MONTHS
  )
}

/** Leading `YYYY-MM-DD` of an ISO timestamp, or null when malformed. */
function isoDay(value: string | null | undefined): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec((value ?? '').trim())
  return match ? match[1] : null
}

/**
 * Active accounts that still auto-renew but have not been paid for a while.
 * Only `recurring` accounts with `auto_renew` truthy and no `cancelled_at`.
 */
export function findDormantSubscriptions(
  subs: DormantSub[],
  payments: Array<{ subscription_id: number; paid_at: string }>,
  opts: DormantOptions
): DormantRow[] {
  const threshold = clampDormantMonths(opts.minMonths)
  const today = parseYearMonth(opts.today)
  if (!today) return []
  const todayDay = isoDay(opts.today)
  if (!todayDay) return []

  // Latest non-future payment per subscription.
  const lastPaidBySub = new Map<number, string>()
  for (const payment of payments) {
    const day = isoDay(payment?.paid_at)
    if (!day) continue
    if (day > todayDay) continue
    const known = lastPaidBySub.get(payment.subscription_id)
    if (known === undefined || day > known) lastPaidBySub.set(payment.subscription_id, day)
  }

  const rows: DormantRow[] = []
  for (const sub of subs) {
    if (sub.billing_model !== 'recurring') continue
    if (!sub.auto_renew) continue
    if (sub.cancelled_at?.trim()) continue

    const lastPaidAt = lastPaidBySub.get(sub.id) ?? null
    if (lastPaidAt === null) {
      rows.push({
        id: sub.id,
        title: sub.title,
        monthsSinceLastPayment: null,
        lastPaidAt: null,
        neverPaid: true
      })
      continue
    }

    const paid = parseYearMonth(lastPaidAt)
    if (!paid) continue
    const months = monthDifference(paid, today)
    if (months < threshold) continue
    rows.push({
      id: sub.id,
      title: sub.title,
      monthsSinceLastPayment: months,
      lastPaidAt,
      neverPaid: false
    })
  }

  rows.sort((a, b) => {
    const aMonths = a.monthsSinceLastPayment
    const bMonths = b.monthsSinceLastPayment
    if (aMonths === null && bMonths === null) return a.title.localeCompare(b.title)
    // Never-paid accounts rank last but are still reported.
    if (aMonths === null) return 1
    if (bMonths === null) return -1
    if (bMonths !== aMonths) return bMonths - aMonths
    return a.title.localeCompare(b.title)
  })

  return rows
}

/* -------------------------------------------------------------------------- */
/* Category budgets                                                           */
/* -------------------------------------------------------------------------- */

export interface CategoryBudgetRow {
  categoryId: number
  name: string
  /** null when no limit is set for this category. */
  limit: number | null
  /** Projected total due in the month, in the primary currency. */
  due: number
  /** due / limit x 100, capped at 150; 0 when there is no limit. */
  pct: number
  over: boolean
  /** max(0, limit - due); 0 when there is no limit. */
  remaining: number
}

/** SQLite settings key holding one category's monthly limit. */
export function categoryBudgetSettingKey(categoryId: number): string {
  return `category_budget_limit_${categoryId}`
}

/**
 * One row per category: what is due this month against the optional monthly cap.
 * `limits` maps category id -> raw setting string (`src/shared/settingsKeys`
 * conventions: empty/missing means no cap). Invalid or non-positive values mean
 * no cap — the same parsing rule as `src/renderer/src/lib/budget.ts`.
 */
export function computeCategoryBudgets(
  subs: Array<CashflowSub & { category_id: number | null }>,
  categories: Array<{ id: number; name: string }>,
  limits: Record<number, string | null | undefined>,
  monthStartDay: string,
  monthEndDay: string
): CategoryBudgetRow[] {
  const dueByCategory = new Map<number, number>()
  for (const sub of subs) {
    if (sub.category_id === null || sub.category_id === undefined) continue
    const amount = sub.amount_qar_snapshot
    if (amount === null || amount === undefined) continue
    const dueCount = listDueDatesInInclusiveRange(sub, monthStartDay, monthEndDay).length
    if (dueCount === 0) continue
    dueByCategory.set(
      sub.category_id,
      (dueByCategory.get(sub.category_id) ?? 0) + dueCount * amount
    )
  }

  return categories
    .map((category) => {
      const due = dueByCategory.get(category.id) ?? 0
      const limit = parseBudgetLimit(limits[category.id])
      const pct = limit === null ? 0 : Math.min(150, (due / limit) * 100)
      return {
        categoryId: category.id,
        name: category.name,
        limit,
        due,
        pct,
        over: limit !== null && due > limit,
        remaining: limit === null ? 0 : Math.max(0, limit - due)
      }
    })
    .sort((a, b) => (b.due !== a.due ? b.due - a.due : a.name.localeCompare(b.name)))
}

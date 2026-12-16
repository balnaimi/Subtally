import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  formatISO,
  parseISO,
  isValid,
  subDays,
  subMonths,
  subWeeks,
  subYears
} from 'date-fns'
import type { IntervalUnit } from '../types'

const VALID_INTERVAL_UNITS: ReadonlySet<string> = new Set(['day', 'week', 'month', 'year'])

/**
 * Coerce a stored value to a unit the scheduler can step. Legacy backups can
 * carry `quarter` / `custom_months`, which `addBillingSteps` cannot advance —
 * that made "mark as paid" appear to do nothing.
 */
export function normalizeIntervalUnit(unit: string | null | undefined): IntervalUnit | null {
  const value = (unit ?? '').trim().toLowerCase()
  return VALID_INTERVAL_UNITS.has(value) ? (value as IntervalUnit) : null
}

/** Hard cap on generated payment anniversaries (also protects the UI loop). */
const MAX_PAYMENT_STEPS = 5000

/** Advance by one billing period (count × unit). */
export function addBillingSteps(from: Date, unit: IntervalUnit | null, count: number): Date {
  const n = Math.max(1, count || 1)
  if (!unit) return from
  switch (unit) {
    case 'day':
      return addDays(from, n)
    case 'week':
      return addWeeks(from, n)
    case 'month':
      return addMonths(from, n)
    case 'year':
      return addYears(from, n)
    default:
      return from
  }
}

/** Step backward from next due to estimate period start. */
export function subtractBillingSteps(end: Date, unit: IntervalUnit, count: number): Date {
  const n = Math.max(1, count || 1)
  switch (unit) {
    case 'day':
      return subDays(end, n)
    case 'week':
      return subWeeks(end, n)
    case 'month':
      return subMonths(end, n)
    case 'year':
      return subYears(end, n)
    default:
      return end
  }
}

export function formatDateInput(d: Date): string {
  return formatISO(d, { representation: 'date' })
}

export function parseDateInput(s: string | null | undefined): Date | null {
  if (!s?.trim()) return null
  const d = parseISO(s.trim())
  return isValid(d) ? d : null
}

/** Payment anniversaries from `anchorDay` onward, spaced by billing, each ≤ `untilDay` inclusive. */
export function listPaymentDatesThrough(
  anchorDay: string,
  untilDay: string,
  unit: IntervalUnit | null,
  count: number
): string[] {
  const until = parseDateInput(untilDay)
  let cur = parseDateInput(anchorDay)
  if (!until || !cur || cur > until || !unit) return []
  const n = Math.max(1, count || 1)
  const isoList: string[] = []
  // MAX_STEPS + monotonic guard: a unit the scheduler cannot step returns the
  // same date, which used to make this loop run forever and freeze the renderer.
  let guard = 0
  while (cur <= until && guard < MAX_PAYMENT_STEPS) {
    guard += 1
    isoList.push(formatDateInput(cur))
    const next = addBillingSteps(cur, unit, n)
    if (next.getTime() <= cur.getTime()) break
    cur = next
  }
  return isoList
}

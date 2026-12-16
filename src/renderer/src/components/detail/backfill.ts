import type { TFunction } from 'i18next'
import type { IntervalUnit } from '../../types'
import type { SubscriptionListRow } from '../../db/repo'
import {
  addBillingSteps,
  formatDateInput,
  normalizeIntervalUnit,
  parseDateInput,
  listPaymentDatesThrough
} from '../../lib/schedule'

/**
 * Next due date after backfilling a run of payments: step forward from the last
 * inserted slot until the date lands after today (bounded against a bad step).
 */
export function computeBackfillNextDueDate(
  isoDates: string[],
  unit: IntervalUnit,
  cnt: number,
  todayStr: string
): string | null {
  if (isoDates.length === 0) return null
  const lastInserted = isoDates[isoDates.length - 1]!
  let d = parseDateInput(lastInserted)
  if (!d) return null
  let nextStr = formatDateInput(addBillingSteps(d, unit, cnt))
  let guard = 0
  while (nextStr <= todayStr && guard < 5000) {
    const stepped = addBillingSteps(d, unit, cnt)
    if (stepped.getTime() <= d.getTime()) break
    d = stepped
    nextStr = formatDateInput(d)
    guard += 1
  }
  return nextStr
}

export type BackfillEvent = {
  subId: number
  paidAt: string
  amountOriginal: number | null
  currency: string
  amountQar: number | null
  renewalStepCount: number
  note: string
}

export type BackfillPlan =
  | { ok: false; message: string }
  | { ok: true; events: BackfillEvent[]; nextDueDate: string | null; count: number }

/**
 * Validate the requested backfill window and build the payment rows it would
 * create. Returns the user-facing message when the window cannot be used.
 */
export function buildBackfillPlan(
  sub: SubscriptionListRow,
  subId: number,
  from: string,
  until: string,
  paidDateKeys: Set<string>,
  advanceNext: boolean,
  t: TFunction
): BackfillPlan {
  if (sub.billing_model !== 'recurring' || !sub.interval_unit) {
    return { ok: false, message: t('detail.backfillNeedsRecurring') }
  }
  const start = from.trim()
  const end = until.trim()
  if (!start || !end) {
    return { ok: false, message: t('detail.backfillNeedDates') }
  }
  if (end < start) {
    return { ok: false, message: t('detail.backfillUntilBeforeFrom') }
  }
  const cnt = Math.max(1, sub.interval_count ?? 1)
  const unit = normalizeIntervalUnit(sub.interval_unit)
  if (!unit) {
    return { ok: false, message: t('detail.backfillNeedsRecurring') }
  }
  const allSlots = listPaymentDatesThrough(start, end, unit, cnt)
  const isoDates = allSlots.filter((d) => !paidDateKeys.has(d))
  if (isoDates.length === 0) {
    return { ok: false, message: t('detail.backfillNothingNew') }
  }

  const amtOriginal = Number.isFinite(sub.amount_original) ? sub.amount_original : null
  const amtPrimary = sub.amount_qar_snapshot
  const cur = sub.currency_code
  const autoNote = t('detail.backfillNoteAuto')

  let nextDueDate: string | null = null
  if (advanceNext && isoDates.length > 0) {
    nextDueDate = computeBackfillNextDueDate(isoDates, unit, cnt, formatDateInput(new Date()))
  }

  return {
    ok: true,
    events: isoDates.map((paidAt) => ({
      subId,
      paidAt,
      amountOriginal: amtOriginal,
      currency: cur,
      amountQar: amtPrimary,
      renewalStepCount: cnt,
      note: autoNote
    })),
    nextDueDate,
    count: isoDates.length
  }
}

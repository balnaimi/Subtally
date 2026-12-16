import type { SubscriptionListRow } from '../../db/repo'
import {
  addBillingSteps,
  formatDateInput,
  normalizeIntervalUnit,
  parseDateInput
} from '../../lib/schedule'

/** Due date to store with a recorded payment (null when no advance is wanted). */
export function computePaymentNextDueDate(
  sub: SubscriptionListRow,
  paidAt: string,
  advanceRecurring: boolean,
  renewalStepsForPayment: number | null
): string | null {
  if (!(sub.billing_model === 'recurring' && advanceRecurring)) return null
  const unit = normalizeIntervalUnit(sub.interval_unit)
  const base = parseDateInput(sub.next_due_date) ?? parseDateInput(paidAt) ?? new Date()
  const cnt = renewalStepsForPayment ?? Math.max(1, sub.interval_count ?? 1)
  let next = addBillingSteps(base, unit ?? 'month', cnt)
  if (next.getTime() <= base.getTime()) next = addBillingSteps(base, 'month', cnt)
  return formatDateInput(next)
}

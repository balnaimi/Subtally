import type { SubscriptionListRow } from '../../db/repo'
import type { DueProgressInput } from '../../lib/dueProgress'

/** Narrow the detail row to the fields the due-progress bar needs. */
export function progressSubFor(sub: SubscriptionListRow): DueProgressInput {
  return {
    next_due_date: sub.next_due_date,
    start_date: sub.start_date,
    billing_model: sub.billing_model,
    interval_unit: sub.interval_unit,
    interval_months: sub.interval_months,
    interval_count: Math.max(1, sub.interval_count ?? 1)
  }
}

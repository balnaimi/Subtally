import type { SubscriptionListRow } from '../../db/repo'
import { computeDueProgress, dueProgressTone, type DueProgressInput } from '../../lib/dueProgress'
import {
  isFreeAccount,
  accountPaymentStatus,
  accountPaymentBadgeClass
} from '../../lib/subscriptionKind'

export type SortKey = 'next_due' | 'title' | 'category' | 'amount' | 'primary'
export type PageTab = 'active' | 'deleted' | 'trash'
export type StatusChip = 'all' | 'dueSoon' | 'overdue'

export function categoryTagClass(categoryId: number | null | undefined): string {
  if (categoryId == null) return 'tag-primary'
  const classes = ['tag-primary', 'tag-info', 'tag-success'] as const
  return classes[categoryId % classes.length]
}

export function progressInput(s: SubscriptionListRow): DueProgressInput {
  return {
    next_due_date: s.next_due_date,
    start_date: s.start_date,
    billing_model: s.billing_model,
    interval_unit: s.interval_unit,
    interval_months: s.interval_months,
    interval_count: Math.max(1, s.interval_count ?? 1)
  }
}

export function payBadgeClass(status: ReturnType<typeof accountPaymentStatus>): string {
  return accountPaymentBadgeClass(status)
}

export function sortSubscriptionRows(
  items: SubscriptionListRow[],
  sortKey: SortKey,
  sortDir: 'asc' | 'desc',
  collatorLocale: string
): SubscriptionListRow[] {
  const arr = [...items]
  const mul = sortDir === 'asc' ? 1 : -1
  arr.sort((a, b) => {
    const pinDiff = (b.is_pinned ?? 0) - (a.is_pinned ?? 0)
    if (pinDiff !== 0) return pinDiff
    switch (sortKey) {
      case 'next_due':
        if (!a.next_due_date && !b.next_due_date) return 0
        if (!a.next_due_date) return 1
        if (!b.next_due_date) return -1
        return a.next_due_date.localeCompare(b.next_due_date) * mul
      case 'title':
        return a.title.localeCompare(b.title, collatorLocale) * mul
      case 'category':
        return (a.category_name ?? '').localeCompare(b.category_name ?? '', collatorLocale) * mul
      case 'amount':
        return (a.amount_original - b.amount_original) * mul
      case 'primary': {
        const aq = a.amount_qar_snapshot ?? -Infinity
        const bq = b.amount_qar_snapshot ?? -Infinity
        return (aq - bq) * mul
      }
      default:
        return 0
    }
  })
  return arr
}

export function summarizeList(visibleItems: SubscriptionListRow[]): {
  dueSoonCount: number
  overdueCount: number
  active: number
} {
  let dueSoonCount = 0
  let overdueCount = 0
  for (const s of visibleItems) {
    if (isFreeAccount(s) || !s.next_due_date) continue
    const prog = computeDueProgress(progressInput(s))
    if (!prog) continue
    const tone = dueProgressTone(prog)
    if (tone === 'overdue' || tone === 'due') overdueCount += 1
    else if (tone === 'urgent' || tone === 'warn') dueSoonCount += 1
  }
  return { dueSoonCount, overdueCount, active: visibleItems.length }
}

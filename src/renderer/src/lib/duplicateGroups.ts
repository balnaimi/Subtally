/**
 * Accounts that look like the same subscription, and may therefore be paid twice.
 *
 * Similar-account detection already existed but only ever ran *inside* one
 * account's detail screen or an import preview, so a user only saw a duplicate if
 * they happened to open one of the two accounts. This turns the same similarity
 * key into a proactive list.
 *
 * Grouping reuses `subscriptionSimilarity` so the report and the merge screen can
 * never disagree about what counts as a duplicate.
 */

import {
  normalizeTitle,
  hostnameNorm,
  subscriptionSimilarityKey
} from './subscriptionSimilarity'

/** The columns the grouping needs; `SubscriptionListRow` satisfies this. */
export interface DuplicateCandidate {
  id: number
  title: string
  website_url?: string | null
  account_label?: string | null
  login_username?: string | null
  amount_qar_snapshot?: number | null
  next_due_date?: string | null
  interval_unit?: string | null
  interval_count?: number | null
  billing_model?: string | null
}

export interface DuplicateRow {
  id: number
  title: string
  accountLabel: string | null
  amountPrimary: number | null
  nextDueDate: string | null
}

export interface DuplicateGroup {
  /** Similarity key shared by every row in the group. */
  key: string
  rows: DuplicateRow[]
  /** Sum of the known primary-currency amounts, spread over one billing period. */
  totalPrimary: number
}

function monthsPerCharge(unit: string | null | undefined, count: number | null | undefined): number {
  const n = Math.max(1, Number(count ?? 1) || 1)
  switch (unit) {
    case 'day':
      return n / 30
    case 'week':
      return n / 4.345
    case 'year':
      return n * 12
    default:
      return n
  }
}

/** Rough monthly cost, only used to rank the report — never shown as a total. */
function monthlyPrimary(row: DuplicateCandidate): number | null {
  const amount = row.amount_qar_snapshot
  if (amount === null || amount === undefined) return null
  if (row.billing_model && row.billing_model !== 'recurring') return amount
  return amount / monthsPerCharge(row.interval_unit, row.interval_count)
}

/**
 * Groups accounts that share a similarity key. Groups of one are dropped, and a
 * key that carries neither a title nor a host is ignored so that unnamed
 * accounts are not reported as duplicates of each other.
 */
export function findDuplicateGroups(candidates: DuplicateCandidate[]): DuplicateGroup[] {
  const groups = new Map<string, DuplicateGroup>()

  for (const row of candidates) {
    const title = normalizeTitle(row.title)
    const host = hostnameNorm(row.website_url ?? undefined)
    if (!title && !host) continue

    const key = subscriptionSimilarityKey(
      row.title,
      row.website_url,
      row.account_label,
      row.login_username
    )
    if (!key) continue

    const monthly = monthlyPrimary(row)
    const group = groups.get(key) ?? { key, rows: [], totalPrimary: 0 }
    group.rows.push({
      id: row.id,
      title: row.title,
      accountLabel: row.account_label?.trim() || null,
      amountPrimary: row.amount_qar_snapshot ?? null,
      nextDueDate: row.next_due_date ?? null
    })
    // Keep a comparable figure even when part of the group has no amount.
    group.totalPrimary += monthly ?? 0
    groups.set(key, group)
  }

  return [...groups.values()]
    .filter((group) => group.rows.length > 1)
    .map((group) => ({
      ...group,
      rows: [...group.rows].sort((a, b) => a.title.localeCompare(b.title) || a.id - b.id)
    }))
    .sort(
      (a, b) =>
        b.totalPrimary - a.totalPrimary ||
        b.rows.length - a.rows.length ||
        a.rows[0].title.localeCompare(b.rows[0].title)
    )
}

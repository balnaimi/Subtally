import type { SubscriptionListRow } from '../../db/repo'

/** Primary-currency value of an edited amount, using the stored FX snapshot. */
export function primaryFromEntered(
  sub: SubscriptionListRow | null,
  entered: number
): number | null {
  if (!sub || sub.amount_qar_snapshot == null) return null
  const original = Number(sub.amount_original)
  if (!Number.isFinite(original) || original === 0) return sub.amount_qar_snapshot
  return Math.round(entered * (sub.amount_qar_snapshot / original) * 100) / 100
}

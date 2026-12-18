interface MonthlyCostInput {
  billing_model: string
  amount_qar_snapshot: number | null
  interval_unit: string | null
  interval_count: number | null
}

/** Rough primary-currency monthly equivalent of a recurring account. */
export function monthlyPrimaryCost(row: MonthlyCostInput): number {
  if (row.billing_model !== 'recurring') return 0
  const amount = row.amount_qar_snapshot
  if (amount == null) return 0
  const count = Math.max(1, Number(row.interval_count ?? 1) || 1)
  const monthsPerCharge =
    row.interval_unit === 'day'
      ? count / 30
      : row.interval_unit === 'week'
        ? count / 4.345
        : row.interval_unit === 'year'
          ? count * 12
          : count
  return monthsPerCharge > 0 ? amount / monthsPerCharge : 0
}

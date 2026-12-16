import { describe, expect, it } from 'vitest'
import {
  categoryBudgetSettingKey,
  clampDormantMonths,
  computeCategoryBudgets,
  findDormantSubscriptions,
  forecastNextMonths,
  type CategoryBudgetRow,
  type DormantSub
} from './insightsExtra'

type TestSub = DormantSub & { category_id: number | null }

/** Minimal subscription fixture; every field can be overridden per test. */
function makeSub(overrides: Partial<TestSub> = {}): TestSub {
  return {
    id: 1,
    title: 'Service',
    billing_model: 'recurring',
    interval_unit: 'month',
    interval_count: 1,
    start_date: null,
    next_due_date: '2025-01-15',
    end_date: null,
    cancelled_at: null,
    amount_qar_snapshot: 10,
    auto_renew: 1,
    category_id: null,
    ...overrides
  }
}

function rowFor(rows: CategoryBudgetRow[], categoryId: number): CategoryBudgetRow {
  const row = rows.find((candidate) => candidate.categoryId === categoryId)
  if (!row) throw new Error(`Missing category row ${categoryId}`)
  return row
}

describe('forecastNextMonths', () => {
  it('projects a monthly subscription into each calendar month', () => {
    const result = forecastNextMonths([makeSub()], '2025-01-01', 3)

    expect(result.months.map((m) => m.monthKey)).toEqual(['2025-01', '2025-02', '2025-03'])
    expect(result.months.map((m) => m.dueCount)).toEqual([1, 1, 1])
    expect(result.totalPrimary).toBe(30)
    expect(result.dueCount).toBe(3)
  })

  it('projects a yearly subscription only in its renewal month', () => {
    const sub = makeSub({
      interval_unit: 'year',
      next_due_date: '2025-02-10',
      amount_qar_snapshot: 120
    })

    const result = forecastNextMonths([sub], '2025-01-01', 3)

    expect(result.months.map((m) => m.totalPrimary)).toEqual([0, 120, 0])
    expect(result.dueCount).toBe(1)
    expect(result.totalPrimary).toBe(120)
  })

  it('steps every three months when interval_count is three', () => {
    const sub = makeSub({ interval_count: 3, next_due_date: '2025-01-20' })

    const result = forecastNextMonths([sub], '2025-01-01', 7)

    expect(result.months.map((m) => m.dueCount)).toEqual([1, 0, 0, 1, 0, 0, 1])
    expect(result.dueCount).toBe(3)
  })

  it('stops projecting at end_date', () => {
    const sub = makeSub({ next_due_date: '2025-01-10', end_date: '2025-03-05' })

    const result = forecastNextMonths([sub], '2025-01-01', 6)

    expect(result.months.map((m) => m.dueCount)).toEqual([1, 1, 0, 0, 0, 0])
    expect(result.dueCount).toBe(2)
  })

  it('excludes cancelled and free accounts', () => {
    const cancelled = makeSub({ id: 1, cancelled_at: '2025-01-01' })
    const free = makeSub({ id: 2, billing_model: 'free_account' })

    const result = forecastNextMonths([cancelled, free], '2025-01-01', 3)

    expect(result.totalPrimary).toBe(0)
    expect(result.dueCount).toBe(0)
  })

  it('picks the earliest peak and the lowest non-zero month as lightest', () => {
    const january = makeSub({
      id: 1,
      interval_unit: 'year',
      next_due_date: '2025-01-05',
      amount_qar_snapshot: 10
    })
    const march = makeSub({
      id: 2,
      interval_unit: 'year',
      next_due_date: '2025-03-05',
      amount_qar_snapshot: 20
    })
    const april = makeSub({
      id: 3,
      interval_unit: 'year',
      next_due_date: '2025-04-05',
      amount_qar_snapshot: 20
    })

    const result = forecastNextMonths([january, march, april], '2025-01-01', 4)

    expect(result.months.map((m) => m.totalPrimary)).toEqual([10, 0, 20, 20])
    expect(result.peak?.monthKey).toBe('2025-03')
    expect(result.lightest?.monthKey).toBe('2025-01')
  })

  it('returns no peak or lightest when every month is zero', () => {
    const zero = makeSub({ amount_qar_snapshot: 0 })

    const result = forecastNextMonths([zero], '2025-01-01', 3)

    expect(result.peak).toBeNull()
    expect(result.lightest).toBeNull()
    expect(result.dueCount).toBe(3)
    expect(result.totalPrimary).toBe(0)
  })

  it('clamps the requested month window to 1..36', () => {
    expect(forecastNextMonths([], '2025-01-01', 0).months).toHaveLength(1)
    expect(forecastNextMonths([], '2025-01-01', 99).months).toHaveLength(36)
  })

  it('rolls month keys across a year boundary', () => {
    const result = forecastNextMonths([], '2025-11-15', 3)

    expect(result.months.map((m) => m.monthKey)).toEqual(['2025-11', '2025-12', '2026-01'])
    expect(result.months.map((m) => m.isoStart)).toEqual(['2025-11-01', '2025-12-01', '2026-01-01'])
  })

  it('returns an empty result for a malformed start day', () => {
    const result = forecastNextMonths([makeSub()], 'not-a-date', 3)

    expect(result.months).toEqual([])
    expect(result.peak).toBeNull()
    expect(result.lightest).toBeNull()
  })
})

describe('findDormantSubscriptions', () => {
  it('includes an account exactly at the threshold and excludes one month under', () => {
    const atThreshold = makeSub({ id: 1, title: 'At threshold' })
    const oneUnder = makeSub({ id: 2, title: 'One month under' })
    const payments = [
      { subscription_id: 1, paid_at: '2025-01-20' },
      { subscription_id: 2, paid_at: '2025-02-20' }
    ]

    const rows = findDormantSubscriptions([atThreshold, oneUnder], payments, {
      minMonths: 6,
      today: '2025-07-15'
    })

    expect(rows.map((r) => r.id)).toEqual([1])
    expect(rows[0].monthsSinceLastPayment).toBe(6)
    expect(rows[0].neverPaid).toBe(false)
    expect(rows[0].lastPaidAt).toBe('2025-01-20')
  })

  it('counts whole calendar months rather than dividing elapsed days', () => {
    const sub = makeSub({ id: 1, title: 'Calendar months' })
    // 2025-06-30 to 2025-07-01 is a single day apart, but one calendar month.
    const rows = findDormantSubscriptions([sub], [{ subscription_id: 1, paid_at: '2025-06-30' }], {
      minMonths: 1,
      today: '2025-07-01'
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].monthsSinceLastPayment).toBe(1)
  })

  it('reports never-paid accounts last and flags them', () => {
    const oldest = makeSub({ id: 1, title: 'Oldest' })
    const neverPaid = makeSub({ id: 2, title: 'Never paid' })
    const payments = [{ subscription_id: 1, paid_at: '2024-06-01' }]

    const rows = findDormantSubscriptions([neverPaid, oldest], payments, {
      minMonths: 3,
      today: '2025-07-15'
    })

    expect(rows.map((r) => r.id)).toEqual([1, 2])
    expect(rows[1].neverPaid).toBe(true)
    expect(rows[1].lastPaidAt).toBeNull()
    expect(rows[1].monthsSinceLastPayment).toBeNull()
  })

  it('ignores payments dated in the future', () => {
    const sub = makeSub({ id: 1, title: 'Future payment' })
    const payments = [{ subscription_id: 1, paid_at: '2025-08-01' }]

    const rows = findDormantSubscriptions([sub], payments, { minMonths: 1, today: '2025-07-15' })

    expect(rows).toHaveLength(1)
    expect(rows[0].neverPaid).toBe(true)
  })

  it('only considers recurring, auto-renewing, non-cancelled accounts', () => {
    const oneTime = makeSub({ id: 1, title: 'One time', billing_model: 'one_time' })
    const noRenewal = makeSub({ id: 2, title: 'No renewal', auto_renew: 0 })
    const cancelled = makeSub({ id: 3, title: 'Cancelled', cancelled_at: '2024-01-01' })

    const rows = findDormantSubscriptions([oneTime, noRenewal, cancelled], [], {
      minMonths: 1,
      today: '2025-07-15'
    })

    expect(rows).toEqual([])
  })

  it('sorts equal dormancy by title ascending', () => {
    const bravo = makeSub({ id: 1, title: 'Bravo' })
    const alpha = makeSub({ id: 2, title: 'Alpha' })
    const payments = [
      { subscription_id: 1, paid_at: '2024-01-10' },
      { subscription_id: 2, paid_at: '2024-01-10' }
    ]

    const rows = findDormantSubscriptions([bravo, alpha], payments, {
      minMonths: 1,
      today: '2025-07-15'
    })

    expect(rows.map((r) => r.title)).toEqual(['Alpha', 'Bravo'])
  })

  it('uses the most recent payment when several exist', () => {
    const sub = makeSub({ id: 1, title: 'Repeat payer' })
    const payments = [
      { subscription_id: 1, paid_at: '2024-01-01' },
      { subscription_id: 1, paid_at: '2025-06-01' }
    ]

    const rows = findDormantSubscriptions([sub], payments, { minMonths: 6, today: '2025-07-15' })

    expect(rows).toEqual([])
  })

  it('clamps the dormant threshold', () => {
    expect(clampDormantMonths(0)).toBe(1)
    expect(clampDormantMonths(100)).toBe(60)
    expect(clampDormantMonths(undefined)).toBe(6)
  })
})

describe('computeCategoryBudgets', () => {
  const categories = [
    { id: 1, name: 'Streaming' },
    { id: 2, name: 'Music' },
    { id: 3, name: 'Empty' }
  ]

  it('caps pct at 150 and reports an over-limit category', () => {
    const sub = makeSub({ category_id: 1, amount_qar_snapshot: 250, next_due_date: '2025-06-10' })

    const row = rowFor(
      computeCategoryBudgets([sub], categories, { 1: '100' }, '2025-06-01', '2025-06-30'),
      1
    )

    expect(row.limit).toBe(100)
    expect(row.due).toBe(250)
    expect(row.pct).toBe(150)
    expect(row.over).toBe(true)
    expect(row.remaining).toBe(0)
  })

  it('reports remaining budget for a category under its cap', () => {
    const sub = makeSub({ category_id: 1, amount_qar_snapshot: 40, next_due_date: '2025-06-10' })

    const row = rowFor(
      computeCategoryBudgets([sub], categories, { 1: '100' }, '2025-06-01', '2025-06-30'),
      1
    )

    expect(row.pct).toBe(40)
    expect(row.over).toBe(false)
    expect(row.remaining).toBe(60)
  })

  it('returns an uncapped row for a category with no limit', () => {
    const rows = computeCategoryBudgets([], categories, {}, '2025-06-01', '2025-06-30')
    const row = rowFor(rows, 3)

    expect(row.limit).toBeNull()
    expect(row.due).toBe(0)
    expect(row.pct).toBe(0)
    expect(row.over).toBe(false)
    expect(row.remaining).toBe(0)
  })

  it('returns a row for every category, even with nothing due', () => {
    const rows = computeCategoryBudgets([], categories, {}, '2025-06-01', '2025-06-30')

    expect(rows.map((r) => r.categoryId).sort((a, b) => a - b)).toEqual([1, 2, 3])
  })

  it('treats invalid or non-positive limit strings as no cap', () => {
    const sub = makeSub({ category_id: 1, amount_qar_snapshot: 50, next_due_date: '2025-06-10' })

    for (const raw of ['abc', '', '   ', '0', '-5']) {
      const row = rowFor(
        computeCategoryBudgets(
          [sub],
          [{ id: 1, name: 'One' }],
          { 1: raw },
          '2025-06-01',
          '2025-06-30'
        ),
        1
      )
      expect(row.limit).toBeNull()
      expect(row.pct).toBe(0)
      expect(row.over).toBe(false)
      expect(row.remaining).toBe(0)
    }
  })

  it('ignores accounts without a category', () => {
    const uncategorised = makeSub({
      category_id: null,
      amount_qar_snapshot: 500,
      next_due_date: '2025-06-10'
    })

    const rows = computeCategoryBudgets([uncategorised], categories, {}, '2025-06-01', '2025-06-30')

    expect(rows.every((r) => r.due === 0)).toBe(true)
  })

  it('sorts by due descending then name ascending', () => {
    const streaming = makeSub({
      id: 1,
      category_id: 1,
      amount_qar_snapshot: 10,
      next_due_date: '2025-06-05'
    })
    const music = makeSub({
      id: 2,
      category_id: 2,
      amount_qar_snapshot: 30,
      next_due_date: '2025-06-05'
    })

    const rows = computeCategoryBudgets(
      [streaming, music],
      categories,
      {},
      '2025-06-01',
      '2025-06-30'
    )

    expect(rows.map((r) => r.categoryId)).toEqual([2, 1, 3])
  })
})

describe('categoryBudgetSettingKey', () => {
  it('builds a stable per-category settings key', () => {
    expect(categoryBudgetSettingKey(7)).toBe('category_budget_limit_7')
  })
})

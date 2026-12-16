import { describe, expect, it } from 'vitest'
import { addBillingSteps, listPaymentDatesThrough, normalizeIntervalUnit } from './schedule'

describe('normalizeIntervalUnit', () => {
  it('accepts the units the scheduler can step', () => {
    for (const unit of ['day', 'week', 'month', 'year'] as const) {
      expect(normalizeIntervalUnit(unit)).toBe(unit)
    }
  })

  it('rejects legacy and unknown units instead of returning them', () => {
    expect(normalizeIntervalUnit('quarter')).toBeNull()
    expect(normalizeIntervalUnit('custom_months')).toBeNull()
    expect(normalizeIntervalUnit('')).toBeNull()
    expect(normalizeIntervalUnit(null)).toBeNull()
    expect(normalizeIntervalUnit(undefined)).toBeNull()
  })

  it('is case and whitespace tolerant', () => {
    expect(normalizeIntervalUnit(' MONTH ')).toBe('month')
  })
})

describe('addBillingSteps', () => {
  it('returns the same date for a unit it cannot step', () => {
    // This is exactly why callers must normalize first: a no-op step left
    // "mark as paid" writing the same due date back.
    const from = new Date(2026, 0, 15)
    expect(addBillingSteps(from, 'quarter' as never, 1).getTime()).toBe(from.getTime())
  })

  it('steps months and years', () => {
    expect(addBillingSteps(new Date(2026, 0, 15), 'month', 2).getMonth()).toBe(2)
    expect(addBillingSteps(new Date(2026, 0, 15), 'year', 1).getFullYear()).toBe(2027)
  })
})

describe('listPaymentDatesThrough', () => {
  it('lists every anniversary inclusive of both ends', () => {
    expect(listPaymentDatesThrough('2026-01-15', '2026-04-15', 'month', 1)).toEqual([
      '2026-01-15',
      '2026-02-15',
      '2026-03-15',
      '2026-04-15'
    ])
  })

  it('terminates instead of looping forever when the unit cannot step', () => {
    // It yields the anchor itself and stops; before the guard this looped until
    // the process ran out of memory.
    const result = listPaymentDatesThrough('2026-01-15', '2036-01-15', 'quarter' as never, 1)
    expect(result).toEqual(['2026-01-15'])
  })

  it('terminates for a zero-length period', () => {
    const result = listPaymentDatesThrough('2026-01-15', '2036-01-15', 'month', 0)
    expect(result.length).toBeGreaterThan(0)
  })

  it('returns nothing for an inverted range', () => {
    expect(listPaymentDatesThrough('2026-05-01', '2026-01-01', 'month', 1)).toEqual([])
  })
})

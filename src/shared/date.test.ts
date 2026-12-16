import { describe, expect, it } from 'vitest'
import { addLocalDays, localIsoDateInDays, toLocalIsoDate } from './date'

/**
 * Regression tests for the local-calendar helpers.
 *
 * Deriving "today" from `toISOString()` yields the UTC day, which is a day
 * behind for the app's primary timezone late in the evening / early morning.
 */
describe('toLocalIsoDate', () => {
  it('formats the local calendar day with zero padding', () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(toLocalIsoDate(new Date(2026, 11, 31))).toBe('2026-12-31')
  })

  it('does not roll over to the next UTC day for a late local evening', () => {
    // 23:30 local: UTC would already be (or still be) a different day in some zones,
    // and the old implementation returned the UTC date.
    const late = new Date(2026, 5, 15, 23, 30, 0)
    expect(toLocalIsoDate(late)).toBe('2026-06-15')
  })

  it('does not roll back for an early local morning', () => {
    const early = new Date(2026, 5, 15, 0, 30, 0)
    expect(toLocalIsoDate(early)).toBe('2026-06-15')
  })
})

describe('addLocalDays', () => {
  it('crosses month and year boundaries', () => {
    expect(toLocalIsoDate(addLocalDays(new Date(2026, 0, 31), 1))).toBe('2026-02-01')
    expect(toLocalIsoDate(addLocalDays(new Date(2026, 11, 31), 1))).toBe('2027-01-01')
  })

  it('does not mutate its input', () => {
    const base = new Date(2026, 5, 15)
    addLocalDays(base, 10)
    expect(toLocalIsoDate(base)).toBe('2026-06-15')
  })

  it('handles a leap day', () => {
    expect(localIsoDateInDays(0)).toBe(toLocalIsoDate())
    expect(toLocalIsoDate(addLocalDays(new Date(2028, 1, 28), 1))).toBe('2028-02-29')
  })
})

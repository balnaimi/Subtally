import { describe, expect, it } from 'vitest'
import { buildSubscriptionQuery } from './repo'

/**
 * Regression tests for the list query builder.
 *
 * Every placeholder in the generated SQL must have exactly one bound value:
 * reusing a single `$n` several times produced "Too few parameter values were
 * provided" and broke search completely.
 */
describe('buildSubscriptionQuery', () => {
  function placeholderCount(sql: string): number {
    return (sql.match(/\$\d+/g) ?? []).length
  }

  it('binds one value per placeholder for a plain filter', () => {
    const { sql, args } = buildSubscriptionQuery({ categoryId: 3 })
    expect(placeholderCount(sql)).toBe(args.length)
    expect(args).toEqual([3])
  })

  it('binds one value per placeholder for a search filter', () => {
    const { sql, args } = buildSubscriptionQuery({ search: 'netflix' })
    // title, notes, account_label, holder, website_url, category name, tags
    expect(placeholderCount(sql)).toBe(7)
    expect(args).toHaveLength(7)
    expect(new Set(args)).toEqual(new Set(['%netflix%']))
  })

  it('keeps placeholder numbering unique when filters combine', () => {
    const { sql, args } = buildSubscriptionQuery({
      categoryId: 1,
      currency: 'usd',
      dueWithinDays: 30,
      search: 'a%b_c',
      recordKind: 'paid',
      incompleteOnly: true
    })
    expect(placeholderCount(sql)).toBe(args.length)
    const numbers = (sql.match(/\$(\d+)/g) ?? []).map((m) => Number(m.slice(1)))
    expect(Math.max(...numbers)).toBe(args.length)
  })

  it('escapes LIKE wildcards in the search term', () => {
    const { args } = buildSubscriptionQuery({ search: '50%_off' })
    expect(args[0]).toBe('%50\\%\\_off%')
  })

  it('uses the local calendar day for the due window', () => {
    const { args } = buildSubscriptionQuery({ dueWithinDays: 7 })
    const limit = args[args.length - 1] as string
    const expected = new Date()
    expected.setDate(expected.getDate() + 7)
    const pad = (n: number) => String(n).padStart(2, '0')
    expect(limit).toBe(
      `${expected.getFullYear()}-${pad(expected.getMonth() + 1)}-${pad(expected.getDate())}`
    )
  })
})

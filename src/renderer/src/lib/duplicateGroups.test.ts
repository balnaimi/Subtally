import { describe, expect, it } from 'vitest'
import { findDuplicateGroups, type DuplicateCandidate } from './duplicateGroups'

function row(over: Partial<DuplicateCandidate> & { id: number; title: string }): DuplicateCandidate {
  return {
    website_url: null,
    account_label: null,
    login_username: null,
    amount_qar_snapshot: 30,
    next_due_date: '2026-06-01',
    interval_unit: 'month',
    interval_count: 1,
    billing_model: 'recurring',
    ...over
  }
}

describe('findDuplicateGroups', () => {
  it('returns nothing when every account is distinct', () => {
    expect(
      findDuplicateGroups([
        row({ id: 1, title: 'Netflix', website_url: 'https://netflix.com' }),
        row({ id: 2, title: 'Spotify', website_url: 'https://spotify.com' })
      ])
    ).toEqual([])
  })

  it('groups the same service split across two rows', () => {
    const groups = findDuplicateGroups([
      row({ id: 1, title: 'Netflix', website_url: 'https://www.netflix.com', amount_qar_snapshot: 40 }),
      row({ id: 2, title: 'Netflix', website_url: 'netflix.com', amount_qar_snapshot: 40 }),
      row({ id: 3, title: 'Spotify', website_url: 'spotify.com' })
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0].rows.map((r) => r.id)).toEqual([1, 2])
    expect(groups[0].totalPrimary).toBe(80)
  })

  it('keeps accounts on the same service but different logins apart', () => {
    const groups = findDuplicateGroups([
      row({ id: 1, title: 'Netflix', account_label: 'personal' }),
      row({ id: 2, title: 'Netflix', account_label: 'work' })
    ])
    expect(groups).toEqual([])
  })

  it('ignores rows with neither a title nor a website', () => {
    // Otherwise every unnamed account would be reported as a duplicate of every
    // other one.
    expect(findDuplicateGroups([row({ id: 1, title: '   ' }), row({ id: 2, title: '' })])).toEqual([])
  })

  it('ranks groups by what they cost, normalising the billing period', () => {
    const groups = findDuplicateGroups([
      // Two yearly accounts of 120 each → 10/month each, 20/month for the pair.
      row({ id: 1, title: 'Domain A', website_url: 'a.example', amount_qar_snapshot: 120, interval_unit: 'year' }),
      row({ id: 2, title: 'Domain A', website_url: 'a.example', amount_qar_snapshot: 120, interval_unit: 'year' }),
      // Two monthly accounts of 40 each → 80/month for the pair, so this ranks first.
      row({ id: 3, title: 'Netflix', website_url: 'netflix.com', amount_qar_snapshot: 40 }),
      row({ id: 4, title: 'Netflix', website_url: 'netflix.com', amount_qar_snapshot: 40 })
    ])

    expect(groups.map((g) => g.rows[0].title)).toEqual(['Netflix', 'Domain A'])
    expect(groups[1].totalPrimary).toBe(20)
  })

  it('counts a quarterly account as a third of its amount per month', () => {
    const groups = findDuplicateGroups([
      row({ id: 1, title: 'Host', website_url: 'host.example', amount_qar_snapshot: 90, interval_unit: 'month', interval_count: 3 }),
      row({ id: 2, title: 'Host', website_url: 'host.example', amount_qar_snapshot: 90, interval_unit: 'month', interval_count: 3 })
    ])
    expect(groups[0].totalPrimary).toBe(60)
  })

  it('still reports a group whose amounts are unknown', () => {
    const groups = findDuplicateGroups([
      row({ id: 1, title: 'Mystery', website_url: 'mystery.example', amount_qar_snapshot: null }),
      row({ id: 2, title: 'Mystery', website_url: 'mystery.example', amount_qar_snapshot: null })
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0].totalPrimary).toBe(0)
    expect(groups[0].rows[0].amountPrimary).toBeNull()
  })
})

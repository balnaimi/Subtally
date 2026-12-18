// @vitest-environment jsdom
/**
 * The FTS5 search index: correctness first, speed second.
 *
 * The list used to filter with `LIKE '%term%'`. Moving to an FTS5 trigram index
 * must not change *which* rows match, so these tests pin the substring
 * behaviour (including substrings inside longer words) and check that every
 * write path keeps the index in sync.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestDb, installApi, type TestDb } from './harness'
import {
  buildSubscriptionQuery,
  loadSubscriptions,
  resetSearchIndexProbe
} from '../src/renderer/src/db/repo'

let db: TestDb

function seed(row: {
  title: string
  notes?: string
  account?: string
  site?: string
  tags?: string
  categoryId?: number
}): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (title, notes, account_label, website_url, tags, category_id, billing_model,
          amount_original, currency_code, next_due_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'recurring', 10, 'USD', '2026-06-01', datetime('now'), datetime('now'))`
    )
    .run(
      row.title,
      row.notes ?? null,
      row.account ?? null,
      row.site ?? null,
      row.tags ?? null,
      row.categoryId ?? null
    )
  return Number(info.lastInsertRowid)
}

async function search(term: string): Promise<string[]> {
  const rows = await loadSubscriptions({ search: term })
  return rows.map((r) => r.title)
}

beforeEach(() => {
  db = createTestDb()
  installApi(db)
  resetSearchIndexProbe()
})

afterEach(() => {
  db.close()
})

describe('search index', () => {
  it('is created by the migration along with its sync triggers', () => {
    const names = (
      db
        .prepare("SELECT name FROM sqlite_master WHERE type IN ('table','trigger')")
        .all() as Array<{ name: string }>
    ).map((r) => r.name)
    expect(names).toContain('subscriptions_fts')
    for (const suffix of ['ai', 'ad', 'au']) {
      expect(names).toContain(`subscriptions_fts_${suffix}`)
    }
  })

  it('matches a fragment inside a longer word', async () => {
    seed({ title: 'Netflix Standard Monthly' })
    seed({ title: 'Shahid Basic' })
    expect(await search('flix')).toEqual(['Netflix Standard Monthly'])
  })

  it('matches without regard to Latin case', async () => {
    seed({ title: 'Spotify Premium' })
    expect(await search('SPOTIFY')).toEqual(['Spotify Premium'])
  })

  it('searches notes, account label, website and tags', async () => {
    seed({ title: 'Alpha', notes: 'Shared with family' })
    seed({ title: 'Beta', account: 'work@example.com' })
    seed({ title: 'Gamma', site: 'https://gamma.example.net/billing' })
    seed({ title: 'Delta', tags: 'work,urgent' })

    expect(await search('family')).toEqual(['Alpha'])
    expect(await search('work@example')).toEqual(['Beta'])
    expect(await search('gamma.example')).toEqual(['Gamma'])
    expect(await search('urgent')).toEqual(['Delta'])
  })

  it('still matches the joined category name, which is not indexed', async () => {
    db.prepare("INSERT INTO categories (name, sort_order) VALUES ('Entertainment', 0)").run()
    const catId = Number(
      (db.prepare("SELECT id FROM categories WHERE name = 'Entertainment'").get() as { id: number }).id
    )
    seed({ title: 'Netflix', categoryId: catId })
    seed({ title: 'Other' })
    expect(await search('Entertainment')).toEqual(['Netflix'])
  })

  it('falls back to a LIKE scan for terms shorter than three characters', async () => {
    seed({ title: 'beIN Sports' })
    expect(await search('be')).toEqual(['beIN Sports'])
  })

  it('treats LIKE and FTS wildcards as literal text', async () => {
    seed({ title: '50% off plan' })
    seed({ title: 'plain plan' })
    expect(await search('50%')).toEqual(['50% off plan'])
    expect(await search('"plan"')).toEqual([])
  })

  it('drops the old term after an update and picks up the new one', async () => {
    const id = seed({ title: 'Old Provider' })
    db.prepare('UPDATE subscriptions SET title = ? WHERE id = ?').run('New Provider', id)
    expect(await search('Old Provider')).toEqual([])
    expect(await search('New Provider')).toEqual(['New Provider'])
  })

  it('forgets a deleted row', async () => {
    const id = seed({ title: 'Cancelled Soon' })
    db.prepare('DELETE FROM subscriptions WHERE id = ?').run(id)
    expect(await search('Cancelled Soon')).toEqual([])
  })

  it('produces a set of rows identical to the unindexed LIKE query', async () => {
    seed({ title: 'Netflix Standard' })
    seed({ title: 'netflix premium', notes: 'sharing' })
    seed({ title: 'Shahid' })

    const indexed = (await search('netflix')).sort()
    // Same term through the portable scan, bypassing the probe.
    const { sql, args } = buildSubscriptionQuery({ search: 'netflix' })
    const scanned = (db.prepare(sql.replace(/\$(\d+)/g, '?')).all(...args) as Array<{ title: string }>)
      .map((r) => r.title)
      .sort()

    expect(scanned).toEqual(indexed)
    expect(indexed).toEqual(['Netflix Standard', 'netflix premium'])
  })
})

describe('buildSubscriptionQuery with the index', () => {
  it('consults the FTS table and keeps one value per placeholder', () => {
    const { sql, args } = buildSubscriptionQuery({ search: 'netflix', ftsIndex: true })
    expect(sql).toContain('subscriptions_fts MATCH')
    expect(args).toHaveLength(3)
    expect(args[0]).toBe('"netflix"')
    expect(args[1]).toBe('%netflix%')
    expect(args[2]).toBe('%netflix%')
    expect(sql).toContain('s.holder')
    expect((sql.match(/\$\d+/g) ?? []).length).toBe(args.length)
  })

  it('escapes an embedded quote so it cannot become an FTS operator', () => {
    const { args } = buildSubscriptionQuery({ search: 'say "hi"', ftsIndex: true })
    expect(args[0]).toBe('"say ""hi"""')
  })

  it('uses the portable LIKE scan when the caller has no index', () => {
    const { sql, args } = buildSubscriptionQuery({ search: 'netflix' })
    expect(sql).not.toContain('subscriptions_fts')
    expect(args).toHaveLength(7)
    expect(sql).toContain('s.holder')
  })
})

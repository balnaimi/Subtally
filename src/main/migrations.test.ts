/**
 * The upgrade chain: a database written by an older build must reach the current
 * schema with every row intact.
 *
 * `runMigrations` is monolithic, so each test builds the *historical* database it
 * wants to upgrade — using the v1 DDL the app still ships, or by removing the
 * parts a later step adds. That keeps the "past" pinned in the test instead of
 * re-deriving it from today's code.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { CURRENT_SCHEMA_VERSION, runMigrations } from './migrations'
import { SCHEMA_V1_STATEMENTS } from './schema'
import { SUBSCRIPTIONS_FTS_TABLE } from '../shared/searchIndex'

const FTS_TRIGGERS = [
  `${SUBSCRIPTIONS_FTS_TABLE}_ai`,
  `${SUBSCRIPTIONS_FTS_TABLE}_ad`,
  `${SUBSCRIPTIONS_FTS_TABLE}_au`
]

function newDatabase(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  return db
}

/** A database exactly as the first shipped schema left it. */
function v1Database(): Database.Database {
  const db = newDatabase()
  for (const stmt of SCHEMA_V1_STATEMENTS) db.exec(stmt)
  db.exec('CREATE TABLE schema_version (version INTEGER NOT NULL)')
  db.prepare('INSERT INTO schema_version (version) VALUES (1)').run()
  return db
}

function schemaVersion(db: Database.Database): number {
  return (db.prepare('SELECT version FROM schema_version LIMIT 1').get() as { version: number })
    .version
}

function count(db: Database.Database, table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n
}

function tableColumnNames(db: Database.Database, table: string): string[] {
  return (db.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name)
}

function ftsMatches(db: Database.Database, term: string): string[] {
  return (
    db
      .prepare(
        `SELECT title FROM subscriptions WHERE id IN (
           SELECT rowid FROM ${SUBSCRIPTIONS_FTS_TABLE} WHERE ${SUBSCRIPTIONS_FTS_TABLE} MATCH ?
         ) ORDER BY title`
      )
      .all(`"${term}"`) as Array<{ title: string }>
  ).map((r) => r.title)
}

function insertV1Subscription(
  db: Database.Database,
  row: { title: string; model?: string; unit?: string | null; months?: number | null; due?: string }
): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (title, notes, website_url, billing_model, interval_unit, interval_months, auto_renew,
          amount_original, currency_code, amount_qar_snapshot, fx_rate_used, next_due_date,
          is_domain, created_at, updated_at)
       VALUES (?, 'Café note', 'https://example.com', ?, ?, ?, 1, 42.5, 'USD', 155, 3.65, ?, 0,
               '2024-01-01T00:00:00.000Z', '2024-01-01T00:00:00.000Z')`
    )
    .run(row.title, row.model ?? 'recurring', row.unit ?? 'month', row.months ?? 1, row.due ?? null)
  return Number(info.lastInsertRowid)
}

describe('migration chain', () => {
  it('carries a v1 database forward without losing a single row', () => {
    const db = v1Database()
    // Non-ASCII category name, to prove Unicode data survives the upgrade.
    db.prepare("INSERT INTO categories (name, sort_order) VALUES ('Café', 0)").run()
    const catId = Number(
      (db.prepare("SELECT id FROM categories WHERE name = 'Café'").get() as { id: number }).id
    )
    const monthly = insertV1Subscription(db, { title: 'Netflix', due: '2026-02-01' })
    const once = insertV1Subscription(db, {
      title: 'Domain renewal',
      model: 'pay_as_needed',
      unit: null,
      months: null,
      due: '2026-03-15'
    })
    db.prepare('UPDATE subscriptions SET category_id = ? WHERE id = ?').run(catId, monthly)
    const payment = db.prepare(
      `INSERT INTO payment_events (subscription_id, paid_at, amount_original, currency, amount_qar, renewal_years, note)
       VALUES (?, '2025-02-01', 42.5, 'USD', 155, 2, 'Paid')`
    )
    payment.run(monthly)
    payment.run(monthly)
    payment.run(once)

    runMigrations(db)

    expect(schemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION)
    expect(count(db, 'subscriptions')).toBe(2)
    expect(count(db, 'payment_events')).toBe(3)
    expect(count(db, 'categories')).toBe(1)

    const rows = db.prepare('SELECT * FROM subscriptions ORDER BY id').all() as Array<
      Record<string, unknown>
    >
    expect(rows.map((r) => r.title)).toEqual(['Netflix', 'Domain renewal'])
    expect(rows[0].amount_original).toBe(42.5)
    expect(rows[0].amount_qar_snapshot).toBe(155)
    expect(rows[0].fx_rate_used).toBe(3.65)
    expect(rows[0].next_due_date).toBe('2026-02-01')
    expect(rows[0].category_id).toBe(catId)
    expect(rows[0].created_at).toBe('2024-01-01T00:00:00.000Z')
    // The v4 rebuild rewrites `pay_as_needed` into the current billing model.
    expect(rows[1].billing_model).toBe('one_time')
    expect(rows[0].billing_model).toBe('recurring')

    // v9 copies the old renewal length into the step counter it replaced.
    const steps = db
      .prepare('SELECT renewal_step_count AS s FROM payment_events WHERE renewal_years = 2')
      .all() as Array<{ s: number }>
    expect(steps).toHaveLength(3)
    expect(steps.every((r) => r.s === 2)).toBe(true)

    // Columns added long after v1 exist and carry usable defaults.
    const columns = tableColumnNames(db, 'subscriptions')
    for (const col of [
      'tags',
      'account_label',
      'holder',
      'reviewed_at',
      'cancelled_at',
      'trial_ends_on',
      'renewal_cancelled',
      'platform_type',
      'login_username',
      'is_pinned'
    ]) {
      expect(columns).toContain(col)
    }
    expect(rows[0].cancelled_at).toBeNull()
    expect(rows[0].platform_type).toBe('website')
    expect(rows[0].is_pinned).toBe(0)

    // The new full-text index sees the rows that predate it.
    expect(ftsMatches(db, 'Netflix')).toEqual(['Netflix'])
    expect(ftsMatches(db, 'Domain')).toEqual(['Domain renewal'])
    expect(db.prepare("SELECT value FROM settings WHERE key = 'search_fts_enabled'").get()).toEqual(
      { value: '1' }
    )

    db.close()
  })

  it('keeps tag values that a v3 database already stored', () => {
    // Regression: the v10 step used to clear `subscriptions.tags`, and v14 rebuilds
    // the tag vocabulary from exactly that column — so upgrading wiped every tag.
    const db = v1Database()
    db.exec('ALTER TABLE subscriptions ADD COLUMN tags TEXT')
    db.prepare('UPDATE schema_version SET version = 3').run()
    const id = insertV1Subscription(db, { title: 'Tagged', due: '2026-04-01' })
    // Two tags: the v10 step used to wipe exactly this column.
    db.prepare('UPDATE subscriptions SET tags = ? WHERE id = ?').run('Work, Urgent', id)

    runMigrations(db)

    expect(schemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION)
    expect(db.prepare('SELECT tags FROM subscriptions WHERE id = ?').get(id)).toEqual({
      tags: 'Work, Urgent'
    })
    const tagNames = (
      db.prepare('SELECT name FROM tags ORDER BY sort_order').all() as Array<{
        name: string
      }>
    ).map((t) => t.name)
    expect(tagNames).toEqual(['Work', 'Urgent'])
    db.close()
  })

  it('indexes rows that were written before the index existed', () => {
    // A v17 database opens with data and no index at all.
    const db = newDatabase()
    runMigrations(db)
    db.prepare(
      `INSERT INTO subscriptions (title, billing_model, amount_original, currency_code, created_at, updated_at)
       VALUES ('Netflix Monthly Subscription', 'recurring', 10, 'USD', datetime('now'), datetime('now'))`
    ).run()
    for (const trigger of FTS_TRIGGERS) db.exec(`DROP TRIGGER IF EXISTS ${trigger}`)
    db.exec(`DROP TABLE ${SUBSCRIPTIONS_FTS_TABLE}`)
    db.prepare('UPDATE schema_version SET version = 17').run()

    runMigrations(db)

    expect(schemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION)
    // Substring search inside a word finds the row written while the index
    // was missing.
    expect(ftsMatches(db, 'flix')).toEqual(['Netflix Monthly Subscription'])
    db.close()
  })

  it('is safe to run again on an up-to-date database', () => {
    const db = newDatabase()
    runMigrations(db)
    db.prepare(
      `INSERT INTO subscriptions (title, billing_model, amount_original, currency_code, created_at, updated_at)
       VALUES ('Repeated Start', 'recurring', 10, 'USD', datetime('now'), datetime('now'))`
    ).run()

    runMigrations(db)

    expect(schemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION)
    expect(count(db, 'subscriptions')).toBe(1)
    // A duplicate index entry would return the row twice.
    expect(ftsMatches(db, 'Repeated')).toEqual(['Repeated Start'])
    db.close()
  })

  it('finishes an interrupted v11 rebuild that left an empty new table', () => {
    const db = newDatabase()
    runMigrations(db)
    db.prepare(
      `INSERT INTO subscriptions (title, billing_model, amount_original, currency_code, created_at, updated_at)
       VALUES ('Recovery probe', 'recurring', 10, 'USD', datetime('now'), datetime('now'))`
    ).run()
    db.exec(`DROP TABLE IF EXISTS subscriptions_v11_new`)
    db.exec('CREATE TABLE subscriptions_v11_new (id INTEGER PRIMARY KEY)')
    db.prepare('UPDATE schema_version SET version = 10').run()

    runMigrations(db)

    expect(schemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION)
    expect(count(db, 'subscriptions')).toBe(1)
    expect(db.prepare('SELECT title FROM subscriptions').get()).toEqual({ title: 'Recovery probe' })
    expect(count(db, 'sqlite_master')).toBeGreaterThan(0)
    expect(
      db
        .prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'subscriptions_v11_new'")
        .get()
    ).toEqual({ n: 0 })
    expect(ftsMatches(db, 'Recovery')).toEqual(['Recovery probe'])
    db.close()
  })

  it('adds the pause column and keeps paused rows on the way to the current schema', () => {
    const db = newDatabase()
    runMigrations(db)
    // Rewind to a real v18 shape: no pause column at all.
    db.exec('DROP INDEX IF EXISTS idx_subs_paused')
    db.exec('DROP INDEX IF EXISTS idx_subs_active_due')
    db.exec('ALTER TABLE subscriptions DROP COLUMN paused_at')
    db.prepare('UPDATE schema_version SET version = 18').run()
    expect(tableColumnNames(db, 'subscriptions')).not.toContain('paused_at')

    db.prepare(
      `INSERT INTO subscriptions (title, billing_model, amount_original, currency_code, created_at, updated_at)
       VALUES ('Paused later', 'recurring', 5, 'QAR', datetime('now'), datetime('now'))`
    ).run()

    runMigrations(db)

    expect(schemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION)
    expect(tableColumnNames(db, 'subscriptions')).toContain('paused_at')
    // Existing rows default to "not paused" rather than to something truthy.
    expect(db.prepare('SELECT paused_at FROM subscriptions').get()).toEqual({ paused_at: null })
    db.close()
  })

  it('recovers when the interrupted v11 rebuild left the rows only in the new table', () => {
    const db = newDatabase()
    runMigrations(db)
    db.prepare(
      `INSERT INTO subscriptions (title, billing_model, amount_original, currency_code, created_at, updated_at)
       VALUES ('Renamed probe', 'recurring', 10, 'USD', datetime('now'), datetime('now'))`
    ).run()
    db.exec('DROP TABLE IF EXISTS subscriptions_v11_new')
    db.exec('CREATE TABLE subscriptions_v11_new AS SELECT * FROM subscriptions')
    db.exec('DROP TABLE subscriptions')
    db.prepare('UPDATE schema_version SET version = 10').run()

    runMigrations(db)

    expect(schemaVersion(db)).toBe(CURRENT_SCHEMA_VERSION)
    expect(count(db, 'subscriptions')).toBe(1)
    expect(db.prepare('SELECT title FROM subscriptions').get()).toEqual({ title: 'Renamed probe' })
    expect(
      db
        .prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'subscriptions_v11_new'")
        .get()
    ).toEqual({ n: 0 })
    expect(ftsMatches(db, 'Renamed')).toEqual(['Renamed probe'])
    db.close()
  })
})

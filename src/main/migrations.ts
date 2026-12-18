/**
 * Database schema migrations.
 *
 * Kept separate from `index.ts` so the real schema can be created in tests
 * without booting Electron. Every step must be idempotent and crash-safe: a
 * power loss in the middle of an upgrade must never leave the database without
 * the tables the app needs.
 */

import type Database from 'better-sqlite3'
import { SUBSCRIPTIONS_FTS_TABLE } from '../shared/searchIndex'
import { SEARCH_FTS_ENABLED_KEY } from '../shared/settingsKeys'
import { dbSetSetting } from './settings'
import { SCHEMA_V1_STATEMENTS } from './schema'

/** Highest schema version this build understands. */
export const CURRENT_SCHEMA_VERSION = 23

const V4_PAYMENT_SIDE_TABLES_DDL = `
  CREATE TABLE IF NOT EXISTS credit_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand TEXT NOT NULL,
    last4 TEXT NOT NULL,
    exp_month INTEGER NOT NULL,
    exp_year INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS wallet_methods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_code TEXT NOT NULL,
    account_text TEXT NOT NULL,
    linked_card_id INTEGER REFERENCES credit_cards(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`

function sqliteTableExists(database: Database.Database, name: string): boolean {
  const row = database
    .prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1")
    .get(name) as { x: number } | undefined
  return row != null
}

/** True when subscriptions row already migrated to wallet linkage columns (v4 schema). */
function subscriptionsTableIsV4Schema(database: Database.Database): boolean {
  if (!sqliteTableExists(database, 'subscriptions')) return false
  const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
  return cols.some((c) => c.name === 'credit_card_id')
}

type LegacySubV4Migration = {
  id: number
  title: string
  notes: string | null
  website_url: string | null
  category_id: number | null
  billing_model: string
  interval_unit: string | null
  interval_months: number | null
  auto_renew: number
  amount_original: number
  currency_code: string
  amount_qar_snapshot: number | null
  fx_rate_used: number | null
  fx_quote_at: string | null
  start_date: string | null
  next_due_date: string | null
  end_date: string | null
  is_domain: number
  tags: string | null
  created_at: string
  updated_at: string
}

/** Fix leftover temp table from interrupted v4 migrations. */
function recoverSubscriptionsRenameIfNeeded(database: Database.Database): void {
  const hasSubs = sqliteTableExists(database, 'subscriptions')
  const hasLeg = sqliteTableExists(database, 'subscriptions_legacy_v4')
  if (!hasSubs && hasLeg) {
    database.exec('ALTER TABLE subscriptions_legacy_v4 RENAME TO subscriptions')
    return
  }
  if (hasSubs && hasLeg) {
    let c: number | undefined
    try {
      const row = database.prepare('SELECT COUNT(*) AS c FROM subscriptions_legacy_v4').get() as {
        c: number
      }
      c = Number(row?.c ?? 0)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (!msg.includes('no such table')) throw e
      try {
        database.exec('DROP TABLE IF EXISTS subscriptions_legacy_v4')
      } catch {
        /* ignore */
      }
      return
    }
    if ((c ?? 0) === 0) {
      try {
        database.exec('DROP TABLE subscriptions_legacy_v4')
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e)
        if (!msg.includes('no such table')) throw e
      }
    }
  }
}

function insertSubscriptionsFromLegacyV4Rows(
  database: Database.Database,
  legacyRows: LegacySubV4Migration[]
): void {
  const ins = database.prepare(`
      INSERT INTO subscriptions (
        id, title, notes, website_url, category_id, billing_model, interval_unit, interval_months,
        interval_count, auto_renew, amount_original, currency_code, amount_qar_snapshot, fx_rate_used,
        fx_quote_at, start_date, next_due_date, end_date, is_domain, tags, credit_card_id,
        wallet_method_id, created_at, updated_at
      ) VALUES (
        @id, @title, @notes, @website_url, @category_id, @billing_model, @interval_unit, @interval_months,
        @interval_count, @auto_renew, @amount_original, @currency_code, @amount_qar_snapshot, @fx_rate_used,
        @fx_quote_at, @start_date, @next_due_date, @end_date, @is_domain, @tags, @credit_card_id,
        @wallet_method_id, @created_at, @updated_at
      )
    `)
  for (const r of legacyRows) {
    let billing_model: string = r.billing_model === 'pay_as_needed' ? 'one_time' : r.billing_model
    if (
      billing_model !== 'recurring' &&
      billing_model !== 'one_time' &&
      billing_model !== 'free_account'
    ) {
      billing_model = 'one_time'
    }
    let interval_unit = r.interval_unit ?? null
    let interval_months: number | null = r.interval_months
    let interval_count: number
    if (billing_model === 'recurring') {
      let u = interval_unit ?? 'month'
      if (u === 'quarter') {
        u = 'month'
        interval_count = 3
        interval_months = null
      } else if (u === 'custom_months') {
        u = 'month'
        interval_count = Math.max(1, r.interval_months ?? 1)
        interval_months = null
      } else if (u === 'month' || u === 'year') {
        interval_count = 1
      } else if (u === 'day' || u === 'week') {
        interval_count = Math.max(1, r.interval_months ?? 1)
        interval_months = null
      } else {
        u = 'month'
        interval_count = 1
        interval_months = null
      }
      interval_unit = u
    } else {
      interval_unit = null
      interval_months = null
      interval_count = 1
    }
    ins.run({
      id: r.id,
      title: r.title,
      notes: r.notes,
      website_url: r.website_url,
      category_id: r.category_id,
      billing_model,
      interval_unit,
      interval_months,
      interval_count,
      auto_renew: r.auto_renew,
      amount_original: r.amount_original,
      currency_code: r.currency_code,
      amount_qar_snapshot: r.amount_qar_snapshot,
      fx_rate_used: r.fx_rate_used,
      fx_quote_at: r.fx_quote_at,
      start_date: r.start_date,
      next_due_date: r.next_due_date,
      end_date: r.end_date,
      is_domain: r.is_domain,
      // v3 added `tags` and the legacy copy carries it, so dropping it here lost
      // every tag on the way from v3 to v4 — and v14 rebuilds the tag vocabulary
      // from exactly this column.
      tags: r.tags ?? null,
      credit_card_id: null,
      wallet_method_id: null,
      created_at: r.created_at,
      updated_at: r.updated_at
    })
  }
}

function completeV4MigrationCleanup(database: Database.Database): void {
  if (sqliteTableExists(database, 'subscriptions_legacy_v4')) {
    database.exec('DROP TABLE subscriptions_legacy_v4')
  }
  const maxRow = database.prepare('SELECT MAX(id) AS m FROM subscriptions').get() as {
    m: number | null
  }
  const maxId = maxRow.m ?? 0
  database.prepare("DELETE FROM sqlite_sequence WHERE name = 'subscriptions'").run()
  if (maxId > 0) {
    database
      .prepare("INSERT INTO sqlite_sequence (name, seq) VALUES ('subscriptions', ?)")
      .run(maxId)
  }
  database.prepare('UPDATE schema_version SET version = 4').run()
}

/**
 * Interrupted migration can leave an empty v4 `subscriptions` shell plus legacy rows —
 * finish without dropping data.
 */
function resumeV4IfEmptySubsWithLegacy(database: Database.Database): boolean {
  if (!sqliteTableExists(database, 'subscriptions_legacy_v4')) return false
  if (!subscriptionsTableIsV4Schema(database)) return false
  const nSubs =
    (database.prepare('SELECT COUNT(*) AS n FROM subscriptions').get() as { n: number }).n ?? 0
  if (nSubs > 0) return false
  const nLeg =
    (database.prepare('SELECT COUNT(*) AS n FROM subscriptions_legacy_v4').get() as { n: number })
      .n ?? 0
  if (nLeg === 0) return false
  database.exec(V4_PAYMENT_SIDE_TABLES_DDL)
  const legacyRows = database
    .prepare('SELECT * FROM subscriptions_legacy_v4')
    .all() as LegacySubV4Migration[]
  insertSubscriptionsFromLegacyV4Rows(database, legacyRows)
  completeV4MigrationCleanup(database)
  return true
}

/** Searchable `subscriptions` columns, mirrored 1:1 into the FTS index. */
const FTS_INDEXED_COLUMNS = [
  'title',
  'notes',
  'account_label',
  'login_username',
  'website_url',
  'tags'
] as const

/**
 * Builds (or repairs) the FTS5 search index and the triggers that keep it in
 * sync. Idempotent: safe to run on every start, and safe to re-run after a
 * crash that only got as far as creating the table.
 *
 * The index is external-content (`content='subscriptions'`), so it stores no
 * copy of the text — only the inverted index. Triggers are the single writer, so
 * every raw `INSERT`/`UPDATE`/`DELETE` that reaches SQLite through the generic
 * `dbExecute` bridge keeps the index correct without the app knowing it exists.
 *
 * `rebuild` re-derives the index from `subscriptions`, which is what an upgrade
 * from an older schema needs. Routine starts pass `false`: the triggers have
 * kept the index current, so re-indexing every launch would be wasted work.
 */
export function ensureSubscriptionsSearchIndex(
  database: Database.Database,
  rebuild: boolean
): void {
  if (!sqliteTableExists(database, 'subscriptions')) return
  const columns = FTS_INDEXED_COLUMNS.join(', ')
  const newValues = FTS_INDEXED_COLUMNS.map((c) => `new.${c}`).join(', ')
  const oldValues = FTS_INDEXED_COLUMNS.map((c) => `old.${c}`).join(', ')

  database.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS ${SUBSCRIPTIONS_FTS_TABLE} USING fts5(
      ${columns},
      content='subscriptions',
      content_rowid='id',
      tokenize='trigram'
    );
  `)

  // FTS5 external-content updates are expressed as a `delete` command carrying
  // the *old* values; omitting it would leave stale terms behind on edit.
  database.exec(`
    CREATE TRIGGER IF NOT EXISTS ${SUBSCRIPTIONS_FTS_TABLE}_ai AFTER INSERT ON subscriptions BEGIN
      INSERT INTO ${SUBSCRIPTIONS_FTS_TABLE}(rowid, ${columns}) VALUES (new.id, ${newValues});
    END;
    CREATE TRIGGER IF NOT EXISTS ${SUBSCRIPTIONS_FTS_TABLE}_ad AFTER DELETE ON subscriptions BEGIN
      INSERT INTO ${SUBSCRIPTIONS_FTS_TABLE}(${SUBSCRIPTIONS_FTS_TABLE}, rowid, ${columns})
      VALUES ('delete', old.id, ${oldValues});
    END;
    CREATE TRIGGER IF NOT EXISTS ${SUBSCRIPTIONS_FTS_TABLE}_au AFTER UPDATE ON subscriptions BEGIN
      INSERT INTO ${SUBSCRIPTIONS_FTS_TABLE}(${SUBSCRIPTIONS_FTS_TABLE}, rowid, ${columns})
      VALUES ('delete', old.id, ${oldValues});
      INSERT INTO ${SUBSCRIPTIONS_FTS_TABLE}(rowid, ${columns}) VALUES (new.id, ${newValues});
    END;
  `)

  // Cheap on a fresh table, and the repair path for a database that already had
  // rows before the index existed. `rebuild` discards the index and re-derives
  // it from `subscriptions`, so it also heals any stale entry.
  if (rebuild) {
    database.exec(
      `INSERT INTO ${SUBSCRIPTIONS_FTS_TABLE}(${SUBSCRIPTIONS_FTS_TABLE}) VALUES ('rebuild')`
    )
  }
}

export function runMigrations(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER NOT NULL
    );
  `)
  const row = database.prepare('SELECT version FROM schema_version LIMIT 1').get() as
    { version: number } | undefined
  let version = row?.version
  if (version == null) {
    database.prepare('INSERT INTO schema_version (version) VALUES (0)').run()
    version = 0
  }
  if (version < 1) {
    for (const stmt of SCHEMA_V1_STATEMENTS) {
      database.exec(stmt)
    }
    database.prepare('UPDATE schema_version SET version = 1').run()
    version = 1
  }
  if (version < 2) {
    database.exec(`
      CREATE TABLE IF NOT EXISTS currencies (
        code TEXT PRIMARY KEY COLLATE NOCASE,
        sort_order INTEGER NOT NULL DEFAULT 0
      );
    `)
    database.prepare('UPDATE schema_version SET version = 2').run()
  }
  if (version < 3) {
    // Idempotent: a crash before the version bump used to make every later
    // start fail with "duplicate column name: tags".
    const v3cols = database.pragma('table_info(subscriptions)') as { name: string }[]
    if (!v3cols.some((c) => c.name === 'tags')) {
      database.exec('ALTER TABLE subscriptions ADD COLUMN tags TEXT')
    }
    database.prepare('UPDATE schema_version SET version = 3').run()
  }
  if (version < 4) {
    database.exec('PRAGMA foreign_keys = OFF')
    try {
      recoverSubscriptionsRenameIfNeeded(database)

      if (resumeV4IfEmptySubsWithLegacy(database)) {
        /* schema_version set to 4 inside */
      } else if (subscriptionsTableIsV4Schema(database)) {
        database.exec(V4_PAYMENT_SIDE_TABLES_DDL)
        completeV4MigrationCleanup(database)
      } else {
        const migrate = database.transaction(() => {
          database.exec(V4_PAYMENT_SIDE_TABLES_DDL)

          if (subscriptionsTableIsV4Schema(database)) {
            completeV4MigrationCleanup(database)
            return
          }

          if (!sqliteTableExists(database, 'subscriptions')) {
            throw new Error('subscriptions table missing — cannot migrate to v4')
          }

          if (sqliteTableExists(database, 'subscriptions_legacy_v4')) {
            database.exec('DROP TABLE IF EXISTS subscriptions_legacy_v4')
          }

          database.exec(`CREATE TABLE subscriptions_legacy_v4 AS SELECT * FROM subscriptions`)
          database.exec(`DROP TABLE subscriptions`)

          database.exec(`
      CREATE TABLE subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        notes TEXT,
        website_url TEXT,
        category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        billing_model TEXT NOT NULL CHECK (billing_model IN ('one_time', 'recurring')),
        interval_unit TEXT,
        interval_months INTEGER,
        interval_count INTEGER NOT NULL DEFAULT 1,
        auto_renew INTEGER NOT NULL DEFAULT 0,
        amount_original REAL NOT NULL,
        currency_code TEXT NOT NULL DEFAULT 'USD',
        amount_qar_snapshot REAL,
        fx_rate_used REAL,
        fx_quote_at TEXT,
        start_date TEXT,
        next_due_date TEXT,
        end_date TEXT,
        is_domain INTEGER NOT NULL DEFAULT 0,
        tags TEXT,
        credit_card_id INTEGER REFERENCES credit_cards(id) ON DELETE SET NULL,
        wallet_method_id INTEGER REFERENCES wallet_methods(id) ON DELETE SET NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_subs_category ON subscriptions(category_id);
      CREATE INDEX IF NOT EXISTS idx_subs_next_due ON subscriptions(next_due_date);
    `)
          const legacyRows = database
            .prepare('SELECT * FROM subscriptions_legacy_v4')
            .all() as LegacySubV4Migration[]
          insertSubscriptionsFromLegacyV4Rows(database, legacyRows)
          completeV4MigrationCleanup(database)
        })
        migrate()
      }
    } finally {
      database.exec('PRAGMA foreign_keys = ON')
    }
  }

  const versionAfterFour = database.prepare('SELECT version FROM schema_version LIMIT 1').get() as
    { version: number } | undefined
  version = versionAfterFour?.version ?? version

  if (version < 5) {
    const subN =
      (database.prepare('SELECT COUNT(*) AS n FROM subscriptions').get() as { n: number }).n ?? 0
    const wallN =
      (database.prepare('SELECT COUNT(*) AS n FROM wallet_methods').get() as { n: number }).n ?? 0
    const primRow = database
      .prepare("SELECT value FROM settings WHERE key = 'primary_currency' LIMIT 1")
      .get() as { value: string } | undefined
    const hasPrim = (primRow?.value?.trim().length ?? 0) >= 3
    if (subN > 0 || wallN > 0 || hasPrim) {
      dbSetSetting(database, 'onboarding_complete', '1')
    }
    database.prepare('UPDATE schema_version SET version = 5').run()
  }

  const versionAfterFive = database.prepare('SELECT version FROM schema_version LIMIT 1').get() as
    { version: number } | undefined
  version = versionAfterFive?.version ?? version

  if (version < 6) {
    if (sqliteTableExists(database, 'credit_cards')) {
      const cols = database.pragma('table_info(credit_cards)') as { name: string }[]
      if (!cols.some((c) => c.name === 'description')) {
        database.exec('ALTER TABLE credit_cards ADD COLUMN description TEXT')
      }
    }
    database.prepare('UPDATE schema_version SET version = 6').run()
  }

  if (version < 7) {
    if (sqliteTableExists(database, 'subscriptions')) {
      const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
      if (!cols.some((c) => c.name === 'account_label')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN account_label TEXT')
      }
    }
    database.prepare('UPDATE schema_version SET version = 7').run()
  }

  if (version < 8) {
    if (sqliteTableExists(database, 'subscriptions')) {
      const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
      if (!cols.some((c) => c.name === 'cancelled_at')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN cancelled_at TEXT')
      }
    }
    database.prepare('UPDATE schema_version SET version = 8').run()
  }

  if (version < 9) {
    if (sqliteTableExists(database, 'payment_events')) {
      const cols = database.pragma('table_info(payment_events)') as { name: string }[]
      if (!cols.some((c) => c.name === 'renewal_step_count')) {
        database.exec('ALTER TABLE payment_events ADD COLUMN renewal_step_count INTEGER')
        database.exec(
          'UPDATE payment_events SET renewal_step_count = renewal_years WHERE renewal_years IS NOT NULL'
        )
      }
    }
    database.prepare('UPDATE schema_version SET version = 9').run()
  }

  if (version < 10) {
    // This step used to clear `subscriptions.tags` — and v14 rebuilds the tag
    // vocabulary from exactly that column, so upgrading from schema < 10 wiped
    // every tag. Keep the version bump for chain integrity; touch no data.
    database.prepare('UPDATE schema_version SET version = 10').run()
  }

  if (version < 11) {
    // The whole step runs with foreign keys off because it rebuilds the table.
    database.exec('PRAGMA foreign_keys = OFF')
    try {
      // Crash recovery first, and independent of whether `subscriptions` exists:
      // a build without transactions could die either mid-rebuild (leaving a
      // half-written `subscriptions_v11_new` next to the real table) or between
      // `DROP TABLE subscriptions` and the rename (leaving the data only in
      // `subscriptions_v11_new`).
      if (sqliteTableExists(database, 'subscriptions_v11_new')) {
        if (sqliteTableExists(database, 'subscriptions')) {
          // Ambiguous leftovers cannot be trusted; rebuild from the real table.
          database.exec('DROP TABLE subscriptions_v11_new')
        } else {
          database.transaction(() => {
            database.exec('ALTER TABLE subscriptions_v11_new RENAME TO subscriptions')
          })()
        }
      }

      if (sqliteTableExists(database, 'subscriptions')) {
        database.transaction(() => {
          database.exec(`
          CREATE TABLE subscriptions_v11_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            notes TEXT,
            website_url TEXT,
            category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
            billing_model TEXT NOT NULL CHECK (billing_model IN ('one_time', 'recurring', 'free_account')),
            interval_unit TEXT,
            interval_months INTEGER,
            interval_count INTEGER NOT NULL DEFAULT 1,
            auto_renew INTEGER NOT NULL DEFAULT 0,
            amount_original REAL NOT NULL,
            currency_code TEXT NOT NULL DEFAULT 'USD',
            amount_qar_snapshot REAL,
            fx_rate_used REAL,
            fx_quote_at TEXT,
            start_date TEXT,
            next_due_date TEXT,
            end_date TEXT,
            is_domain INTEGER NOT NULL DEFAULT 0,
            tags TEXT,
            credit_card_id INTEGER REFERENCES credit_cards(id) ON DELETE SET NULL,
            wallet_method_id INTEGER REFERENCES wallet_methods(id) ON DELETE SET NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            account_label TEXT,
            cancelled_at TEXT
          );
          INSERT INTO subscriptions_v11_new (
            id, title, notes, website_url, category_id, billing_model, interval_unit, interval_months,
            interval_count, auto_renew, amount_original, currency_code, amount_qar_snapshot,
            fx_rate_used, fx_quote_at, start_date, next_due_date, end_date, is_domain, tags,
            credit_card_id, wallet_method_id, created_at, updated_at, account_label, cancelled_at
          )
          SELECT
            id, title, notes, website_url, category_id, billing_model, interval_unit, interval_months,
            interval_count, auto_renew, amount_original, currency_code, amount_qar_snapshot,
            fx_rate_used, fx_quote_at, start_date, next_due_date, end_date, is_domain, tags,
            credit_card_id, wallet_method_id, created_at, updated_at, account_label, cancelled_at
          FROM subscriptions;
          DROP TABLE subscriptions;
          ALTER TABLE subscriptions_v11_new RENAME TO subscriptions;
          CREATE INDEX IF NOT EXISTS idx_subs_category ON subscriptions(category_id);
          CREATE INDEX IF NOT EXISTS idx_subs_next_due ON subscriptions(next_due_date);
      `)
        })()
      }

      database.exec('CREATE INDEX IF NOT EXISTS idx_subs_category ON subscriptions(category_id)')
      database.exec('CREATE INDEX IF NOT EXISTS idx_subs_next_due ON subscriptions(next_due_date)')
    } finally {
      database.exec('PRAGMA foreign_keys = ON')
    }
    database.prepare('UPDATE schema_version SET version = 11').run()
  }

  if (version < 12) {
    if (sqliteTableExists(database, 'payment_events')) {
      database.exec(
        'CREATE INDEX IF NOT EXISTS idx_payment_events_paid_at ON payment_events(paid_at)'
      )
    }
    database.prepare('UPDATE schema_version SET version = 12').run()
  }

  if (version < 13) {
    if (sqliteTableExists(database, 'subscriptions')) {
      const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
      if (!cols.some((c) => c.name === 'trial_ends_on')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN trial_ends_on TEXT')
      }
      if (!cols.some((c) => c.name === 'renewal_cancelled')) {
        database.exec(
          'ALTER TABLE subscriptions ADD COLUMN renewal_cancelled INTEGER NOT NULL DEFAULT 0'
        )
      }
    }
    database.exec(`
      CREATE TABLE IF NOT EXISTS subscription_audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
        field_name TEXT NOT NULL,
        old_value TEXT,
        new_value TEXT,
        changed_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_audit_sub ON subscription_audit_log(subscription_id);
    `)
    database.prepare('UPDATE schema_version SET version = 13').run()
  }

  if (version < 14) {
    database.exec(`
      CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE COLLATE NOCASE,
        sort_order INTEGER NOT NULL DEFAULT 0
      );
    `)
    const subs = database
      .prepare("SELECT tags FROM subscriptions WHERE tags IS NOT NULL AND TRIM(tags) != ''")
      .all() as { tags: string }[]
    const seen = new Set<string>()
    let sortOrder = 0
    const insert = database.prepare('INSERT OR IGNORE INTO tags (name, sort_order) VALUES (?, ?)')
    for (const row of subs) {
      for (const part of row.tags.split(',')) {
        const name = part.trim()
        if (!name) continue
        const key = name.toLowerCase()
        if (seen.has(key)) continue
        seen.add(key)
        insert.run(name, sortOrder++)
      }
    }
    database.prepare('UPDATE schema_version SET version = 14').run()
  }

  if (version < 15) {
    if (sqliteTableExists(database, 'subscriptions')) {
      const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
      const has = (n: string) => cols.some((c) => c.name === n)
      if (!has('platform_type')) {
        database.exec(
          "ALTER TABLE subscriptions ADD COLUMN platform_type TEXT NOT NULL DEFAULT 'website'"
        )
      }
      if (!has('login_username')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN login_username TEXT')
      }
      if (!has('login_phone')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN login_phone TEXT')
      }
      if (!has('recovery_contact')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN recovery_contact TEXT')
      }
      if (!has('recovery_contact_kind')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN recovery_contact_kind TEXT')
      }
    }
    database.prepare('UPDATE schema_version SET version = 15').run()
  }

  if (version < 16) {
    if (sqliteTableExists(database, 'subscriptions')) {
      const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
      if (!cols.some((c) => c.name === 'is_pinned')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN is_pinned INTEGER NOT NULL DEFAULT 0')
      }
    }
    database.prepare('UPDATE schema_version SET version = 16').run()
  }

  if (version < 17) {
    // Indexes for the queries the UI actually runs: payment history per
    // subscription, the attention/cancelled/pinned filters, trial reminders and
    // the per-card / per-wallet stats joins.
    for (const stmt of [
      'CREATE INDEX IF NOT EXISTS idx_payments_subscription ON payment_events(subscription_id)',
      'CREATE INDEX IF NOT EXISTS idx_subs_cancelled ON subscriptions(cancelled_at)',
      'CREATE INDEX IF NOT EXISTS idx_subs_pinned ON subscriptions(is_pinned)',
      'CREATE INDEX IF NOT EXISTS idx_subs_trial_end ON subscriptions(trial_ends_on)',
      'CREATE INDEX IF NOT EXISTS idx_subs_credit_card ON subscriptions(credit_card_id)',
      'CREATE INDEX IF NOT EXISTS idx_subs_wallet ON subscriptions(wallet_method_id)',
      'CREATE INDEX IF NOT EXISTS idx_subs_status_due ON subscriptions(cancelled_at, next_due_date)'
    ]) {
      try {
        database.exec(stmt)
      } catch {
        /* column/table absent on very old databases */
      }
    }
    database.prepare('UPDATE schema_version SET version = 17').run()
  }

  if (version < 18) {
    // Full-text search index for the accounts list (see `ensureSubscriptionsSearchIndex`).
    // FTS5 ships with the bundled SQLite, but an exotic build without it must not
    // stop the app from opening: record the outcome so the list keeps using its
    // `LIKE` scan instead.
    // Read the *stored* version: the local variable above only tracks the first
    // step, so it cannot tell an upgrade from a routine start.
    const stored =
      (
        database.prepare('SELECT version FROM schema_version LIMIT 1').get() as
          { version: number } | undefined
      )?.version ?? 0
    try {
      ensureSubscriptionsSearchIndex(database, stored < 18)
      dbSetSetting(database, SEARCH_FTS_ENABLED_KEY, '1')
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e)
      console.error(`[subtally] full-text search index unavailable (${detail})`)
      dbSetSetting(database, SEARCH_FTS_ENABLED_KEY, '0')
    }
    database.prepare('UPDATE schema_version SET version = 18').run()
  }

  if (version < 19) {
    // Pause/resume: a paused account stays saved but is left out of due dates,
    // reminders and projections. `cancelled_at` means "ended", which is a
    // different thing, so this gets its own column.
    if (sqliteTableExists(database, 'subscriptions')) {
      const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
      if (!cols.some((c) => c.name === 'paused_at')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN paused_at TEXT')
      }
    }
    for (const stmt of [
      'CREATE INDEX IF NOT EXISTS idx_subs_paused ON subscriptions(paused_at)',
      'CREATE INDEX IF NOT EXISTS idx_subs_active_due ON subscriptions(cancelled_at, paused_at, next_due_date)'
    ]) {
      try {
        database.exec(stmt)
      } catch {
        /* older databases may lack the column */
      }
    }
    database.prepare('UPDATE schema_version SET version = 19').run()
  }

  if (version < 20) {
    // Account holder: a general, free-text person label (self, friend, family
    // member…). Keeping it open-ended avoids deciding for the user who counts
    // as family.
    if (sqliteTableExists(database, 'subscriptions')) {
      const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
      if (!cols.some((c) => c.name === 'holder')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN holder TEXT')
      }
    }
    database.prepare('UPDATE schema_version SET version = 20').run()
  }

  if (version < 21) {
    // Last time the user reviewed this account in the guided review flow.
    if (sqliteTableExists(database, 'subscriptions')) {
      const cols = database.pragma('table_info(subscriptions)') as { name: string }[]
      if (!cols.some((c) => c.name === 'reviewed_at')) {
        database.exec('ALTER TABLE subscriptions ADD COLUMN reviewed_at TEXT')
      }
    }
    database.prepare('UPDATE schema_version SET version = 21').run()
  }

  if (version < 22) {
    // Recently deleted accounts, kept so a mistaken deletion can be restored
    // after the undo toast is gone. Snapshots are account rows only.
    database.exec(`
      CREATE TABLE IF NOT EXISTS trash_entries (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        label TEXT NOT NULL,
        deleted_at TEXT NOT NULL,
        snapshot_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_trash_deleted_at ON trash_entries(deleted_at);
    `)
    database.prepare('UPDATE schema_version SET version = 22').run()
  }

  if (version < 23) {
    // Receipts and invoices attached to an account. The bytes live in SQLite so
    // restored trash entries and backups keep them.
    database.exec(`
      CREATE TABLE IF NOT EXISTS attachments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subscription_id INTEGER NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
        file_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_attachments_subscription
        ON attachments(subscription_id);
    `)
    database.prepare('UPDATE schema_version SET version = 23').run()
  }
}

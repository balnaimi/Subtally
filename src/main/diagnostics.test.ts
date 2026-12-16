import { describe, expect, it } from 'vitest'
import { buildDiagnosticsReport, formatDiagnosticsReport, type DiagnosticsInput } from './diagnostics'
import { createTestDb } from '../../tests/harness/db'

function input(overrides: Partial<DiagnosticsInput> = {}): DiagnosticsInput {
  const db = createTestDb()
  return {
    db,
    dbPath: '/home/user/.config/subtally/subtally.db',
    dbSizeBytes: 98_304,
    schemaVersion: 18,
    appVersion: '4.47.0',
    versions: { electron: '44.0.0', chrome: '140.0.0', node: '22.0.0', v8: '14.0' },
    platform: 'linux',
    arch: 'x64',
    locale: 'ar',
    searchIndexed: true,
    snapshots: [],
    autoBackup: { enabled: true, days: 30, dirConfigured: true, lastRunAt: '2026-05-01T00:00:00.000Z' },
    now: new Date('2026-06-01T12:00:00.000Z'),
    ...overrides
  }
}

describe('buildDiagnosticsReport', () => {
  it('reports the environment, the schema and the row counts', () => {
    const opts = input()
    opts.db
      .prepare(
        `INSERT INTO subscriptions (title, billing_model, amount_original, currency_code, created_at, updated_at)
         VALUES ('Netflix', 'recurring', 42.5, 'USD', datetime('now'), datetime('now'))`
      )
      .run()

    const report = buildDiagnosticsReport(opts)
    opts.db.close()

    expect(report.generatedAt).toBe('2026-06-01T12:00:00.000Z')
    expect(report.app).toEqual({ version: '4.47.0', locale: 'ar' })
    expect(report.runtime.electron).toBe('44.0.0')
    expect(report.database.fileName).toBe('subtally.db')
    expect(report.database.schemaVersion).toBe(18)
    expect(report.database.searchIndexed).toBe(true)
    expect(report.database.tables.subscriptions).toBe(1)
    expect(report.database.tables.payment_events).toBe(0)
    expect(report.database.integrity).toBe('ok')
    expect(report.database.foreignKeyViolations).toBe(0)
    expect(report.recoveryCopies).toEqual({ count: 0, newest: null })
  })

  it('detects a dangling reference the app would otherwise never notice', () => {
    const opts = input()
    // Foreign keys are enforced, so create the orphan the way a corrupted file would.
    opts.db.pragma('foreign_keys = OFF')
    opts.db
      .prepare(
        `INSERT INTO subscriptions (title, category_id, billing_model, amount_original, currency_code, created_at, updated_at)
         VALUES ('Orphan', 999, 'recurring', 1, 'USD', datetime('now'), datetime('now'))`
      )
      .run()
    opts.db.pragma('foreign_keys = ON')

    const report = buildDiagnosticsReport(opts)
    opts.db.close()
    expect(report.database.foreignKeyViolations).toBe(1)
  })

  it('summarises recovery copies by count and newest', () => {
    const opts = input({
      snapshots: [
        { kind: 'migration', fileName: 'a.db', createdAt: '2026-01-01T00:00:00.000Z', sizeBytes: 10 },
        { kind: 'restore', fileName: 'b.db', createdAt: '2026-05-01T00:00:00.000Z', sizeBytes: 20 }
      ]
    })
    const report = buildDiagnosticsReport(opts)
    opts.db.close()
    expect(report.recoveryCopies).toEqual({ count: 2, newest: '2026-05-01T00:00:00.000Z' })
  })

  it('never leaks account data into the shareable text', () => {
    // Includes non-ASCII notes so the check covers Unicode text too.
    const opts = input()
    opts.db
      .prepare(
        `INSERT INTO subscriptions (title, notes, account_label, login_username, billing_model, amount_original, currency_code, created_at, updated_at)
         VALUES ('Netflix Premium', 'Café family plan', 'work@example.com', 'ahmed', 'recurring', 42.5, 'USD', datetime('now'), datetime('now'))`
      )
      .run()

    const text = formatDiagnosticsReport(buildDiagnosticsReport(opts))
    opts.db.close()

    for (const secret of ['Netflix', 'Café', 'work@example.com', 'ahmed', '42.5']) {
      expect(text).not.toContain(secret)
    }
    // …but it must still be useful.
    expect(text).toContain('subscriptions: 1')
    expect(text).toContain('Integrity check: ok')
    expect(text).toContain('Schema version: 18')
  })
})

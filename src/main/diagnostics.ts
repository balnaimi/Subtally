/**
 * Diagnostics report.
 *
 * Written on demand so a user can attach something useful to a bug report. It
 * deliberately contains **no** account data: no titles, no amounts, no logins.
 * Only shapes (row counts), the environment, and the database's own health
 * checks, which is what actually answers "is my file damaged?".
 */

import type Database from 'better-sqlite3'

/** Tables whose row counts say something useful about the user's data volume. */
const COUNTED_TABLES = [
  'subscriptions',
  'payment_events',
  'categories',
  'tags',
  'credit_cards',
  'wallet_methods',
  'subscription_audit_log'
] as const

export interface DiagnosticsInput {
  db: Database.Database
  dbPath: string
  dbSizeBytes: number | null
  schemaVersion: number
  appVersion: string
  versions: { electron: string; chrome: string; node: string; v8: string }
  platform: string
  arch: string
  locale: string
  /** Whether the full-text index exists. */
  searchIndexed: boolean
  snapshots: Array<{ kind: string; fileName: string; createdAt: string; sizeBytes: number }>
  autoBackup: { enabled: boolean; days: number; dirConfigured: boolean; lastRunAt: string | null }
  now?: Date
}

export interface DiagnosticsReport {
  generatedAt: string
  app: { version: string; locale: string }
  runtime: { electron: string; chrome: string; node: string; v8: string; platform: string; arch: string }
  database: {
    fileName: string
    sizeBytes: number | null
    schemaVersion: number
    searchIndexed: boolean
    integrity: string
    foreignKeyViolations: number
    tables: Record<string, number>
  }
  autoBackup: DiagnosticsInput['autoBackup']
  recoveryCopies: { count: number; newest: string | null }
}

/** Newest first is not required; the caller passes whatever `listSnapshots` gave. */
function summariseSnapshots(snapshots: DiagnosticsInput['snapshots']): {
  count: number
  newest: string | null
} {
  if (snapshots.length === 0) return { count: 0, newest: null }
  const newest = snapshots
    .map((s) => s.createdAt)
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a))[0]
  return { count: snapshots.length, newest: newest ?? null }
}

function safeCount(db: Database.Database, table: string): number {
  try {
    const row = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }
    return Number(row?.n ?? 0)
  } catch {
    return -1
  }
}

export function buildDiagnosticsReport(input: DiagnosticsInput): DiagnosticsReport {
  const tables: Record<string, number> = {}
  for (const table of COUNTED_TABLES) tables[table] = safeCount(input.db, table)

  let integrity: string
  try {
    const row = input.db.prepare('PRAGMA quick_check').get() as Record<string, unknown> | undefined
    integrity = row ? String(Object.values(row)[0] ?? 'unknown') : 'unknown'
  } catch (e) {
    integrity = `error: ${e instanceof Error ? e.message : String(e)}`
  }

  let foreignKeyViolations = -1
  try {
    foreignKeyViolations = (
      input.db.prepare('PRAGMA foreign_key_check').all() as unknown[]
    ).length
  } catch {
    /* reported as -1 */
  }

  return {
    generatedAt: (input.now ?? new Date()).toISOString(),
    app: { version: input.appVersion, locale: input.locale },
    runtime: {
      electron: input.versions.electron,
      chrome: input.versions.chrome,
      node: input.versions.node,
      v8: input.versions.v8,
      platform: input.platform,
      arch: input.arch
    },
    database: {
      fileName: input.dbPath.split(/[\\/]/).pop() ?? input.dbPath,
      sizeBytes: input.dbSizeBytes,
      schemaVersion: input.schemaVersion,
      searchIndexed: input.searchIndexed,
      integrity,
      foreignKeyViolations,
      tables
    },
    autoBackup: input.autoBackup,
    recoveryCopies: summariseSnapshots(input.snapshots)
  }
}

/** Human-readable rendering of the same report, for pasting into a message. */
export function formatDiagnosticsReport(report: DiagnosticsReport): string {
  const lines: string[] = []
  lines.push('Subtally diagnostics')
  lines.push(`Generated: ${report.generatedAt}`)
  lines.push('')
  lines.push(`App: ${report.app.version} (locale ${report.app.locale})`)
  lines.push(
    `Runtime: Electron ${report.runtime.electron} / Chrome ${report.runtime.chrome} / Node ${report.runtime.node} / V8 ${report.runtime.v8}`
  )
  lines.push(`Platform: ${report.runtime.platform} ${report.runtime.arch}`)
  lines.push('')
  lines.push(`Database: ${report.database.fileName}`)
  lines.push(`Schema version: ${report.database.schemaVersion}`)
  lines.push(`Size: ${report.database.sizeBytes ?? 'unknown'} bytes`)
  lines.push(`Search index: ${report.database.searchIndexed ? 'present' : 'missing'}`)
  lines.push(`Integrity check: ${report.database.integrity}`)
  lines.push(`Foreign key violations: ${report.database.foreignKeyViolations}`)
  lines.push('')
  lines.push('Row counts:')
  for (const [table, count] of Object.entries(report.database.tables)) {
    lines.push(`  ${table}: ${count < 0 ? 'unavailable' : count}`)
  }
  lines.push('')
  lines.push(
    `Auto backup: ${report.autoBackup.enabled ? 'on' : 'off'} every ${report.autoBackup.days} day(s); folder ${report.autoBackup.dirConfigured ? 'set' : 'not set'}; last run ${report.autoBackup.lastRunAt ?? 'never'}`
  )
  lines.push(
    `Recovery copies: ${report.recoveryCopies.count} (newest ${report.recoveryCopies.newest ?? 'none'})`
  )
  return lines.join('\n')
}

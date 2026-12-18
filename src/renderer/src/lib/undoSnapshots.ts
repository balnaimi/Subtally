/**
 * Captures what a destructive action is about to change, so it can be put back.
 *
 * The snapshot is row-level: whole table rows exactly as SQLite reported them.
 * Undo therefore replays a delete-then-insert instead of trying to reverse each
 * operation, which keeps it correct for the cascading work these actions do
 * (clearing a category from accounts, moving a merged account's payments, …).
 *
 * Tables are restricted to an allowlist and every identifier is checked before it
 * reaches SQL, so nothing captured can turn into arbitrary SQL.
 */

import { getDb } from '../db/database'

export type TableRow = Record<string, unknown>

/** Rows that must exist again, exactly as they were. */
export interface UndoRestore {
  table: string
  rows: TableRow[]
}

/** Ids that must be gone before restoring, because the action created/moved them. */
export interface UndoRemove {
  table: string
  ids: number[]
}

export interface UndoSnapshot {
  restores: UndoRestore[]
  removes: UndoRemove[]
}

/** Every table undo is allowed to touch. */
const UNDOABLE_TABLES = new Set([
  'subscriptions',
  'payment_events',
  'subscription_audit_log',
  'categories',
  'tags',
  'credit_cards',
  'wallet_methods',
  'attachments'
])

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/

function assertTable(table: string): void {
  if (!UNDOABLE_TABLES.has(table) || !IDENTIFIER.test(table)) {
    throw new Error(`undo_unsupported_table:${table}`)
  }
}

function placeholders(from: number, count: number): string {
  return Array.from({ length: count }, (_, i) => `$${from + i}`).join(', ')
}

/** Reads whole rows by primary key; ids are de-duplicated and ordered. */
export async function captureRows(table: string, ids: number[]): Promise<TableRow[]> {
  assertTable(table)
  const unique = [...new Set(ids.filter((n) => Number.isInteger(n)))]
  if (unique.length === 0) return []
  const db = await getDb()
  return db.select<TableRow>(
    `SELECT * FROM ${table} WHERE id IN (${placeholders(1, unique.length)})`,
    unique
  )
}

/** Everything a single account owns: the row, its payments, its audit trail. */
export async function captureAccount(id: number): Promise<UndoSnapshot> {
  const db = await getDb()
  const paymentIds = (
    await db.select<{ id: number }>('SELECT id FROM payment_events WHERE subscription_id = $1', [
      id
    ])
  ).map((r) => r.id)
  const auditIds = (
    await db.select<{ id: number }>(
      'SELECT id FROM subscription_audit_log WHERE subscription_id = $1',
      [id]
    )
  ).map((r) => r.id)
  const attachmentIds = (
    await db.select<{ id: number }>('SELECT id FROM attachments WHERE subscription_id = $1', [id])
  ).map((r) => r.id)

  return {
    restores: [
      { table: 'subscriptions', rows: await captureRows('subscriptions', [id]) },
      { table: 'payment_events', rows: await captureRows('payment_events', paymentIds) },
      {
        table: 'subscription_audit_log',
        rows: await captureRows('subscription_audit_log', auditIds)
      },
      { table: 'attachments', rows: await captureRows('attachments', attachmentIds) }
    ],
    removes: []
  }
}

/** Both sides of a merge: payments may have moved between the two accounts. */
export async function captureMerge(keepId: number, mergeId: number): Promise<UndoSnapshot> {
  const keep = await captureAccount(keepId)
  const merge = await captureAccount(mergeId)
  const keepIds = (keep.restores[0].rows[0]?.id as number | undefined) ?? keepId
  const mergeIds = (merge.restores[0].rows[0]?.id as number | undefined) ?? mergeId

  return {
    restores: [
      { table: 'subscriptions', rows: [...keep.restores[0].rows, ...merge.restores[0].rows] },
      { table: 'payment_events', rows: [...keep.restores[1].rows, ...merge.restores[1].rows] },
      {
        table: 'subscription_audit_log',
        rows: [...keep.restores[2].rows, ...merge.restores[2].rows]
      },
      {
        table: 'attachments',
        rows: [...keep.restores[3].rows, ...merge.restores[3].rows]
      }
    ],
    // Rows the merge created for the surviving account must not survive the undo.
    removes: [
      { table: 'subscriptions', ids: [keepIds, mergeIds] },
      {
        table: 'payment_events',
        ids: [...keep.restores[1].rows, ...merge.restores[1].rows]
          .map((r) => r.id as number)
          .filter((n) => Number.isInteger(n))
      },
      {
        table: 'subscription_audit_log',
        ids: [...keep.restores[2].rows, ...merge.restores[2].rows]
          .map((r) => r.id as number)
          .filter((n) => Number.isInteger(n))
      }
    ]
  }
}

/**
 * Accounts whose columns an action is about to clear (category, tag text, linked
 * card or wallet). Passing the ids keeps the snapshot proportional to the change.
 */
export async function captureAccountRows(ids: number[]): Promise<UndoRestore> {
  return { table: 'subscriptions', rows: await captureRows('subscriptions', ids) }
}

function quoteIdentifiers(columns: string[]): string {
  for (const column of columns) {
    if (!IDENTIFIER.test(column)) throw new Error(`undo_unsupported_column:${column}`)
  }
  return columns.join(', ')
}

/**
 * The inverse statements, in order: remove first (so a row the action re-created
 * is gone and its delete triggers fire), then restore the captured rows.
 */
export function buildUndoOps(snapshot: UndoSnapshot): Array<{ sql: string; params: unknown[] }> {
  const ops: Array<{ sql: string; params: unknown[] }> = []

  for (const remove of snapshot.removes) {
    assertTable(remove.table)
    const ids = [...new Set(remove.ids.filter((n) => Number.isInteger(n)))]
    if (ids.length === 0) continue
    ops.push({
      sql: `DELETE FROM ${remove.table} WHERE id IN (${placeholders(1, ids.length)})`,
      params: ids
    })
  }

  for (const restore of snapshot.restores) {
    assertTable(restore.table)
    for (const row of restore.rows) {
      const columns = Object.keys(row)
      if (columns.length === 0) continue
      // Delete-then-insert rather than INSERT OR REPLACE: REPLACE does not fire
      // the delete triggers, which would leave stale rows in the search index.
      if (typeof row.id === 'number') {
        ops.push({ sql: `DELETE FROM ${restore.table} WHERE id = $1`, params: [row.id] })
      }
      ops.push({
        sql: `INSERT INTO ${restore.table} (${quoteIdentifiers(columns)}) VALUES (${placeholders(1, columns.length)})`,
        params: columns.map((c) => row[c])
      })
    }
  }

  return ops
}

/** Applies a snapshot atomically. */
export async function applyUndoSnapshot(snapshot: UndoSnapshot): Promise<void> {
  const ops = buildUndoOps(snapshot)
  if (ops.length === 0) return
  const db = await getDb()
  await db.executeTransaction(ops)
}

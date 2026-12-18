import { getDb } from '../db/database'
import { buildUndoOps, type UndoSnapshot } from './undoSnapshots'

export const TRASH_RETENTION_DAYS = 30

const ACCOUNT_TABLES = new Set([
  'subscriptions',
  'payment_events',
  'subscription_audit_log',
  'attachments'
])

export interface TrashEntry {
  id: string
  kind: string
  label: string
  deleted_at: string
}

export type RestoreTrashResult =
  { ok: true; title: string } | { ok: false; reason: 'missing' | 'conflict' | 'invalid' }

function newTrashId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `trash-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

async function purgeExpiredTrash(): Promise<void> {
  const db = await getDb()
  const cutoff = new Date(Date.now() - TRASH_RETENTION_DAYS * 86_400_000).toISOString()
  await db.execute('DELETE FROM trash_entries WHERE deleted_at < $1', [cutoff])
}

/** Remembers a deleted account and its payments/audit rows for 30 days. */
export async function saveTrashedAccount(snapshot: UndoSnapshot, title: string): Promise<string> {
  const db = await getDb()
  await purgeExpiredTrash()
  const id = newTrashId()
  await db.execute(
    `INSERT INTO trash_entries (id, kind, label, deleted_at, snapshot_json)
     VALUES ($1, 'account', $2, $3, $4)`,
    [id, title, new Date().toISOString(), JSON.stringify(snapshot)]
  )
  return id
}

export async function listTrashEntries(): Promise<TrashEntry[]> {
  await purgeExpiredTrash()
  const db = await getDb()
  return db.select<TrashEntry>(
    `SELECT id, kind, label, deleted_at
     FROM trash_entries
     ORDER BY deleted_at DESC`
  )
}

export function trashEntryExpiresAt(deletedAt: string): string {
  const time = Date.parse(deletedAt)
  if (!Number.isFinite(time)) return ''
  return new Date(time + TRASH_RETENTION_DAYS * 86_400_000).toISOString()
}

function parseSnapshot(raw: string): UndoSnapshot | null {
  try {
    const value = JSON.parse(raw) as Partial<UndoSnapshot>
    if (!Array.isArray(value.restores) || !Array.isArray(value.removes)) return null
    return { restores: value.restores, removes: value.removes }
  } catch {
    return null
  }
}

async function hasSnapshotConflict(snapshot: UndoSnapshot): Promise<boolean | null> {
  const db = await getDb()
  for (const restore of snapshot.restores) {
    if (!ACCOUNT_TABLES.has(restore.table)) return null
    for (const row of restore.rows) {
      if (typeof row.id !== 'number') continue
      const found = await db.select<{ id: number }>(
        `SELECT id FROM ${restore.table} WHERE id = $1`,
        [row.id]
      )
      if (found.length > 0) return true
    }
  }
  return false
}

/**
 * Restores an account snapshot and removes its trash row in one transaction.
 * If a record already uses one of the saved ids, restoration is refused rather
 * than overwriting newer data.
 */
export async function restoreTrashEntry(id: string): Promise<RestoreTrashResult> {
  const db = await getDb()
  const found = await db.select<{ label: string; snapshot_json: string }>(
    'SELECT label, snapshot_json FROM trash_entries WHERE id = $1',
    [id]
  )
  const entry = found[0]
  if (!entry) return { ok: false, reason: 'missing' }
  const snapshot = parseSnapshot(entry.snapshot_json)
  if (!snapshot) return { ok: false, reason: 'invalid' }
  const conflict = await hasSnapshotConflict(snapshot)
  if (conflict === null) return { ok: false, reason: 'invalid' }
  if (conflict) return { ok: false, reason: 'conflict' }
  try {
    const ops = buildUndoOps(snapshot)
    ops.push({ sql: 'DELETE FROM trash_entries WHERE id = $1', params: [id] })
    await db.executeTransaction(ops)
    return { ok: true, title: entry.label }
  } catch {
    return { ok: false, reason: 'invalid' }
  }
}

export async function removeTrashEntry(id: string): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM trash_entries WHERE id = $1', [id])
}

export async function emptyTrash(): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM trash_entries')
}

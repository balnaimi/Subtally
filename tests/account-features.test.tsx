// @vitest-environment jsdom
/**
 * Pause/resume, restoring an audited value, and the price-change query.
 *
 * All three work off existing data: pausing only touches a column, and the audit
 * trail already stores both sides of every edit.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestDb, installApi, type TestDb } from './harness'
import {
  loadPriceChanges,
  loadSubscriptionAuditLog,
  loadSubscriptionsForCashflow,
  loadSubscriptionsNeedingAttention,
  pauseSubscription,
  resetSearchIndexProbe,
  resumeSubscription,
  revertSubscriptionAuditField,
  updateSubscription
} from '../src/renderer/src/db/repo'
import { getDb } from '../src/renderer/src/db/database'
import type { Subscription } from '../src/renderer/src/types'

let db: TestDb

function todayIso(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function seed(title: string, amount: number, due = todayIso()): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (title, billing_model, interval_unit, interval_count, auto_renew, amount_original,
          currency_code, amount_qar_snapshot, next_due_date, start_date, created_at, updated_at)
       VALUES (?, 'recurring', 'month', 1, 1, ?, 'QAR', ?, ?, '2020-01-01', datetime('now'), datetime('now'))`
    )
    .run(title, amount, amount, due)
  return Number(info.lastInsertRowid)
}

async function subscription(id: number): Promise<Subscription> {
  const api = await getDb()
  const rows = await api.select<Subscription>('SELECT * FROM subscriptions WHERE id = $1', [id])
  return rows[0]
}

beforeEach(() => {
  db = createTestDb()
  installApi(db)
  resetSearchIndexProbe()
})

afterEach(() => {
  db.close()
})

describe('pausing an account', () => {
  it('takes the account out of every due list without touching its data', async () => {
    const id = seed('Paused plan', 100)

    await pauseSubscription(id)
    const row = await subscription(id)
    expect(row.paused_at).not.toBeNull()
    // Nothing else changed: no cancellation, same amount, same due date.
    expect(row.cancelled_at).toBeNull()
    expect(row.amount_original).toBe(100)
    expect(row.next_due_date).toBe(todayIso())

    expect((await loadSubscriptionsForCashflow()).map((r) => r.id)).not.toContain(id)
    expect((await loadSubscriptionsNeedingAttention()).map((r) => r.id)).not.toContain(id)
  })

  it('brings the account back on resume, keeping the original due date', async () => {
    const id = seed('Paused plan', 100)
    await pauseSubscription(id)
    await resumeSubscription(id)

    const row = await subscription(id)
    expect(row.paused_at).toBeNull()
    expect(row.next_due_date).toBe(todayIso())
    expect((await loadSubscriptionsForCashflow()).map((r) => r.id)).toContain(id)
    expect((await loadSubscriptionsNeedingAttention()).map((r) => r.id)).toContain(id)
  })

  it('leaves unpaused accounts alone', async () => {
    const keep = seed('Active plan', 50)
    const paused = seed('Paused plan', 50)
    await pauseSubscription(paused)

    const rows = await loadSubscriptionsForCashflow()
    expect(rows.map((r) => r.id)).toContain(keep)
    expect(rows.map((r) => r.id)).not.toContain(paused)
  })
})

describe('restoring an audited value', () => {
  it('puts the previous amount back and records the restore', async () => {
    const id = seed('Netflix', 40)
    const before = await subscription(id)

    await updateSubscription(id, { ...before, amount_original: 55 })
    expect((await subscription(id)).amount_original).toBe(55)

    const entries = await loadSubscriptionAuditLog(id)
    const change = entries.find((e) => e.field_name === 'amount_original')
    expect(change?.old_value).toBe('40')
    expect(change?.new_value).toBe('55')

    await revertSubscriptionAuditField(id, 'amount_original', change!.old_value)
    expect((await subscription(id)).amount_original).toBe(40)

    // The restore is itself in the history, so it is not a hole in the trail.
    const after = await loadSubscriptionAuditLog(id)
    const reversal = after.find((e) => e.new_value === '40')
    expect(reversal?.old_value).toBe('55')
  })

  it('refuses a field the audit trail does not own', async () => {
    const id = seed('Netflix', 40)
    // `id` is a real column but not an audited one: only the allowlist may pass.
    await expect(revertSubscriptionAuditField(id, 'id', '1')).rejects.toThrow(
      'audit_field_not_revertible'
    )
    // …and nothing was written by the attempt.
    expect((await subscription(id)).id).toBe(id)
  })

  it('refuses a value that is not a number for the amount field', async () => {
    const id = seed('Netflix', 40)
    await expect(revertSubscriptionAuditField(id, 'amount_original', 'free')).rejects.toThrow(
      'audit_value_not_restorable'
    )
    expect((await subscription(id)).amount_original).toBe(40)
  })
})

describe('price-change history', () => {
  it('reports both sides of an amount change, newest first', async () => {
    const id = seed('Spotify', 20)
    const before = await subscription(id)
    await updateSubscription(id, { ...before, amount_original: 26 })

    const rows = await loadPriceChanges()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      subscription_id: id,
      subscription_title: 'Spotify',
      currency_code: 'QAR',
      old_value: '20',
      new_value: '26'
    })
  })

  it('ignores changes to fields that are not the price', async () => {
    const id = seed('Spotify', 20)
    const before = await subscription(id)
    await updateSubscription(id, { ...before, title: 'Spotify Premium' })

    expect(await loadPriceChanges()).toEqual([])
  })

  it('is empty on a database with no history', async () => {
    seed('Fresh', 10)
    expect(await loadPriceChanges()).toEqual([])
  })
})

// @vitest-environment jsdom
/**
 * Undo for destructive actions.
 *
 * A delete is only "safe" if the data really comes back — including the rows a
 * cascading delete removes (payments, audit trail) and the links an action clears
 * on other tables (category, tag text, card/wallet). These tests check the rows,
 * not just that a toast appeared.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTestDb, installApi, renderWithProviders, setLanguage, text, type TestDb } from './harness'
import { UndoToast } from '../src/renderer/src/components/UndoToast'
import {
  deleteAccountUndoably,
  deleteCategoryUndoably,
  deleteTagUndoably,
  mergeAccountsUndoably
} from '../src/renderer/src/lib/undoActions'
import { dismissUndo, getUndoEntry, offerUndo, runUndo } from '../src/renderer/src/lib/undo'
import { getDb } from '../src/renderer/src/db/database'
import { resetSearchIndexProbe } from '../src/renderer/src/db/repo'

let db: TestDb

function count(table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n
}

function seedAccount(opts: {
  title: string
  categoryId?: number | null
  tags?: string | null
}): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (title, tags, category_id, billing_model, amount_original, currency_code, next_due_date,
          start_date, created_at, updated_at)
       VALUES (?, ?, ?, 'recurring', 42.5, 'USD', '2026-06-01', '2026-01-01', datetime('now'), datetime('now'))`
    )
    .run(opts.title, opts.tags ?? null, opts.categoryId ?? null)
  return Number(info.lastInsertRowid)
}

function seedPayment(subscriptionId: number, paidAt: string): number {
  const info = db
    .prepare(
      `INSERT INTO payment_events (subscription_id, paid_at, amount_original, currency, amount_qar, note)
       VALUES (?, ?, 42.5, 'USD', 155, 'seed')`
    )
    .run(subscriptionId, paidAt)
  return Number(info.lastInsertRowid)
}

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  resetSearchIndexProbe()
  await setLanguage('en')
})

afterEach(() => {
  cleanup()
  dismissUndo()
  db.close()
})

describe('undo snapshots', () => {
  it('brings back an account with its payments and audit trail', async () => {
    const id = seedAccount({ title: 'Netflix' })
    seedPayment(id, '2026-01-01')
    seedPayment(id, '2026-02-01')
    db.prepare(
      `INSERT INTO subscription_audit_log (subscription_id, field_name, old_value, new_value, changed_at)
       VALUES (?, 'title', 'Old', 'Netflix', datetime('now'))`
    ).run(id)

    await deleteAccountUndoably(id, 'Netflix')
    expect(count('subscriptions')).toBe(0)
    expect(count('payment_events')).toBe(0)
    expect(count('subscription_audit_log')).toBe(0)
    expect(getUndoEntry()?.labelKey).toBe('undo.accountDeleted')

    await runUndo()

    expect(count('subscriptions')).toBe(1)
    expect(count('payment_events')).toBe(2)
    expect(count('subscription_audit_log')).toBe(1)
    expect(db.prepare('SELECT title, amount_original FROM subscriptions').get()).toEqual({
      title: 'Netflix',
      amount_original: 42.5
    })
    // The restored row must be searchable again, not just present.
    const dbApi = await getDb()
    const rows = await dbApi.select<{ title: string }>(
      "SELECT title FROM subscriptions WHERE id IN (SELECT rowid FROM subscriptions_fts WHERE subscriptions_fts MATCH ?)",
      ['"Netflix"']
    )
    expect(rows).toEqual([{ title: 'Netflix' }])
    // A completed undo must not stay on offer.
    expect(getUndoEntry()).toBeNull()
  })

  it('reverses a merge, putting the payments back on their own account', async () => {
    const keep = seedAccount({ title: 'Netflix personal' })
    const merge = seedAccount({ title: 'Netflix work' })
    seedPayment(keep, '2026-01-01')
    const mergePayment = seedPayment(merge, '2026-02-01')

    await mergeAccountsUndoably(keep, merge, 'Netflix personal')
    expect(count('subscriptions')).toBe(1)
    // The merged account's payment moved to the survivor.
    expect(
      db.prepare('SELECT subscription_id AS s FROM payment_events WHERE id = ?').get(mergePayment)
    ).toEqual({ s: keep })

    await runUndo()

    expect(count('subscriptions')).toBe(2)
    expect(count('payment_events')).toBe(2)
    expect(
      db.prepare('SELECT subscription_id AS s FROM payment_events WHERE id = ?').get(mergePayment)
    ).toEqual({ s: merge })
    expect(
      (db.prepare('SELECT title FROM subscriptions ORDER BY id').all() as Array<{ title: string }>).map(
        (r) => r.title
      )
    ).toEqual(['Netflix personal', 'Netflix work'])
  })

  it('re-links the accounts a deleted category was cleared from', async () => {
    db.prepare("INSERT INTO categories (name, sort_order) VALUES ('Entertainment', 0)").run()
    const categoryId = Number(
      (db.prepare("SELECT id FROM categories WHERE name = 'Entertainment'").get() as { id: number }).id
    )
    const linked = seedAccount({ title: 'Linked', categoryId })
    const other = seedAccount({ title: 'Other' })

    await deleteCategoryUndoably(categoryId, 'Entertainment')
    expect(count('categories')).toBe(0)
    expect(db.prepare('SELECT category_id AS c FROM subscriptions WHERE id = ?').get(linked)).toEqual(
      { c: null }
    )

    await runUndo()

    expect(count('categories')).toBe(1)
    expect(db.prepare('SELECT category_id AS c FROM subscriptions WHERE id = ?').get(linked)).toEqual(
      { c: categoryId }
    )
    expect(db.prepare('SELECT category_id AS c FROM subscriptions WHERE id = ?').get(other)).toEqual({
      c: null
    })
  })

  it('restores the tag text a deleted tag was stripped from', async () => {
    db.prepare("INSERT INTO tags (name, sort_order) VALUES ('Work', 0)").run()
    const tagId = Number(
      (db.prepare("SELECT id FROM tags WHERE name = 'Work'").get() as { id: number }).id
    )
    const tagged = seedAccount({ title: 'Tagged', tags: 'Work,Urgent' })

    await deleteTagUndoably(tagId, 'Work')
    expect(count('tags')).toBe(0)
    expect(db.prepare('SELECT tags FROM subscriptions WHERE id = ?').get(tagged)).toEqual({
      tags: 'Urgent'
    })

    await runUndo()

    expect(count('tags')).toBe(1)
    expect(db.prepare('SELECT tags FROM subscriptions WHERE id = ?').get(tagged)).toEqual({
      tags: 'Work,Urgent'
    })
  })
})

describe('undo toast', () => {
  it('offers the action and restores the row when the user clicks Undo', async () => {
    const id = seedAccount({ title: 'Spotify' })
    const user = userEvent.setup()

    renderWithProviders(<UndoToast />)
    expect(screen.queryByRole('status')).toBeNull()

    await deleteAccountUndoably(id, 'Spotify')
    const toast = await screen.findByRole('status')
    expect(toast.textContent).toContain(text('undo.accountDeleted'))
    expect(toast.textContent).toContain('Spotify')

    await user.click(screen.getByRole('button', { name: text('undo.button') }))

    await waitFor(() => expect(count('subscriptions')).toBe(1))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })

  it('keeps the offer and reports the failure when the restore cannot run', async () => {
    offerUndo({
      labelKey: 'undo.accountDeleted',
      detail: 'Broken',
      run: async () => {
        throw new Error('boom')
      }
    })
    const user = userEvent.setup()
    renderWithProviders(<UndoToast />)

    await user.click(await screen.findByRole('button', { name: text('undo.button') }))

    await screen.findByText(text('errors.generic'))
    expect(getUndoEntry()).not.toBeNull()
  })

  it('drops the offer after the visible window instead of keeping it forever', () => {
    vi.useFakeTimers()
    try {
      offerUndo({ labelKey: 'undo.categoryDeleted', run: async () => {} })
      renderWithProviders(<UndoToast />)
      expect(screen.getByRole('status')).toBeTruthy()

      // Nothing happens before the window elapses…
      act(() => {
        vi.advanceTimersByTime(11_000)
      })
      expect(getUndoEntry()).not.toBeNull()

      // …and the offer is gone once it does.
      act(() => {
        vi.advanceTimersByTime(2_000)
      })
      expect(getUndoEntry()).toBeNull()
      expect(screen.queryByRole('status')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('lets the user dismiss the offer without undoing anything', async () => {
    const id = seedAccount({ title: 'Keep me' })
    const user = userEvent.setup()
    renderWithProviders(<UndoToast />)

    await deleteAccountUndoably(id, 'Keep me')
    await user.click(await screen.findByRole('button', { name: text('common.close') }))

    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    // Dismissing means "leave it deleted", so the row must stay gone.
    expect(count('subscriptions')).toBe(0)
  })
})

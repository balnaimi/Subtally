// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { deleteAccountUndoably } from '../src/renderer/src/lib/undoActions'
import { dismissUndo, runUndo } from '../src/renderer/src/lib/undo'
import { resetSearchIndexProbe } from '../src/renderer/src/db/repo'
import {
  emptyTrash,
  listTrashEntries,
  removeTrashEntry,
  restoreTrashEntry
} from '../src/renderer/src/lib/trash'
import { TrashTab } from '../src/renderer/src/components/TrashTab'

let db: TestDb

function seedAccount(title: string, forcedId?: number): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (id, title, billing_model, amount_original, currency_code, created_at, updated_at)
       VALUES (?, ?, 'recurring', 42.5, 'USD', datetime('now'), datetime('now'))`
    )
    .run(forcedId ?? null, title)
  return forcedId ?? Number(info.lastInsertRowid)
}

function seedPayment(subscriptionId: number): number {
  const info = db
    .prepare(
      `INSERT INTO payment_events (subscription_id, paid_at, amount_original, currency, amount_qar)
       VALUES (?, '2026-01-01', 42.5, 'USD', 155)`
    )
    .run(subscriptionId)
  return Number(info.lastInsertRowid)
}

function count(table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n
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

describe('trash', () => {
  it('remembers a deleted account and clears the copy after the undo toast is used', async () => {
    const id = seedAccount('Netflix')
    seedPayment(id)

    await deleteAccountUndoably(id, 'Netflix')
    expect(await listTrashEntries()).toMatchObject([{ kind: 'account', label: 'Netflix' }])

    await runUndo()

    expect(await listTrashEntries()).toEqual([])
    expect(count('subscriptions')).toBe(1)
    expect(count('payment_events')).toBe(1)
  })

  it('restores the account and removes its trash entry', async () => {
    const id = seedAccount('Spotify')
    seedPayment(id)
    await deleteAccountUndoably(id, 'Spotify')
    dismissUndo()
    const [entry] = await listTrashEntries()

    const result = await restoreTrashEntry(entry!.id)

    expect(result).toEqual({ ok: true, title: 'Spotify' })
    expect(count('subscriptions')).toBe(1)
    expect(count('payment_events')).toBe(1)
    expect(await listTrashEntries()).toEqual([])
  })

  it('refuses to overwrite an existing record with the same id', async () => {
    const id = seedAccount('Old account', 5)
    await deleteAccountUndoably(id, 'Old account')
    dismissUndo()
    seedAccount('New account', 5)
    const [entry] = await listTrashEntries()

    const result = await restoreTrashEntry(entry!.id)

    expect(result).toEqual({ ok: false, reason: 'conflict' })
    expect(db.prepare('SELECT title FROM subscriptions WHERE id = 5').get()).toEqual({
      title: 'New account'
    })
    expect(await listTrashEntries()).toHaveLength(1)
  })

  it('purges entries older than 30 days and can empty the trash', async () => {
    const old = new Date(Date.now() - 31 * 86_400_000).toISOString()
    db.prepare(
      `INSERT INTO trash_entries (id, kind, label, deleted_at, snapshot_json)
       VALUES ('old', 'account', 'Old', ?, '{"restores":[],"removes":[]}')`
    ).run(old)

    expect(await listTrashEntries()).toEqual([])

    const id = seedAccount('Hulu')
    await deleteAccountUndoably(id, 'Hulu')
    expect(await listTrashEntries()).toHaveLength(1)
    await emptyTrash()
    expect(await listTrashEntries()).toEqual([])
  })

  it('can remove one saved entry permanently', async () => {
    const id = seedAccount('Dropbox')
    await deleteAccountUndoably(id, 'Dropbox')
    const [entry] = await listTrashEntries()
    await removeTrashEntry(entry!.id)
    expect(await listTrashEntries()).toEqual([])
    expect(count('subscriptions')).toBe(0)
  })
})

describe('TrashTab', () => {
  it('lists a deleted account and restores it from the button', async () => {
    const id = seedAccount('Netflix')
    await deleteAccountUndoably(id, 'Netflix')
    dismissUndo()

    renderWithProviders(<TrashTab />)

    expect(await screen.findByText('Netflix')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: text('trash.restore') }))

    expect(await screen.findByText('Restored “Netflix”.')).toBeTruthy()
    expect(await screen.findByText(text('trash.empty'))).toBeTruthy()
    expect(count('subscriptions')).toBe(1)
  })

  it('removes a saved entry only after confirmation', async () => {
    const id = seedAccount('Dropbox')
    await deleteAccountUndoably(id, 'Dropbox')
    dismissUndo()

    renderWithProviders(<TrashTab />)

    fireEvent.click(await screen.findByRole('button', { name: text('trash.deleteForever') }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(
      within(dialog).getByRole('button', { name: text('trash.deleteForeverConfirm') })
    )

    expect(await screen.findByText('Removed “Dropbox” from the trash.')).toBeTruthy()
    expect(await screen.findByText(text('trash.empty'))).toBeTruthy()
    expect(await listTrashEntries()).toEqual([])
  })
})

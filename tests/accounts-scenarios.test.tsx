// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { NewSubscriptionPage } from '../src/renderer/src/pages/NewSubscriptionPage'
import { EditSubscriptionPage } from '../src/renderer/src/pages/EditSubscriptionPage'
import { DetailPage } from '../src/renderer/src/pages/DetailPage'

/** Real English strings from the shipped locale bundle (never hardcoded copies). */
const L = {
  newTitle: text('form.newTitle'),
  serviceName: text('form.freeTitle'),
  payPaid: text('form.accountPayPaid'),
  amount: text('form.amount'),
  startDate: text('form.startDate'),
  websitePlaceholder: text('form.websitePlaceholder'),
  save: text('common.save'),
  cancel: text('common.cancel'),
  delete: text('common.delete'),
  required: text('form.required'),
  invalidNumber: text('form.invalidNumber'),
  confirmDeleteTitle: text('confirmDialog.deleteTitle'),
  confirmDeleteSub: text('detail.confirmDeleteSub'),
  markDeleted: text('detail.markAccountDeleted'),
  deletedConfirmBtn: text('detail.accountDeletedConfirmBtn'),
  deletedTitle: text('detail.accountDeletedTitle'),
  stopPayBtn: text('detail.stopPayBtn'),
  paymentsSectionHeading: text('detail.payments'),
  stopPayConfirmBtn: text('detail.stopPayConfirmBtn'),
  mergeIntoThis: text('accounts.mergeIntoThis'),
  mergeConfirmBtn: text('accounts.mergeConfirmBtn'),
  holder: text('form.holder')
}

let db: TestDb

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
  // The FX hook refreshes rates on mount; keep tests offline and deterministic.
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('offline')
    })
  )
})

afterEach(async () => {
  cleanup()
  // Let in-flight DB promises settle before closing the connection.
  await new Promise((resolve) => setTimeout(resolve, 0))
  db.close()
  vi.unstubAllGlobals()
})

type SeedOptions = {
  title: string
  billingModel?: 'recurring' | 'one_time' | 'free_account'
  amount?: number
  websiteUrl?: string | null
  accountLabel?: string | null
  loginUsername?: string | null
  notes?: string | null
  startDate?: string | null
  nextDueDate?: string | null
  intervalUnit?: string | null
}

/** Direct SQL seed — mirrors how the app's own rows look after a real save. */
function seed(opts: SeedOptions): number {
  const paid = (opts.billingModel ?? 'recurring') !== 'free_account'
  const info = db
    .prepare(
      `INSERT INTO subscriptions (
         title, billing_model, amount_original, currency_code, amount_qar_snapshot, fx_rate_used,
         website_url, account_label, login_username, notes, start_date, next_due_date,
         interval_unit, interval_count, auto_renew, created_at, updated_at
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'), datetime('now'))`
    )
    .run(
      opts.title,
      opts.billingModel ?? 'recurring',
      opts.amount ?? 10,
      'QAR',
      opts.amount ?? 10,
      1,
      opts.websiteUrl ?? null,
      opts.accountLabel ?? null,
      opts.loginUsername ?? null,
      opts.notes ?? null,
      opts.startDate ?? (paid ? '2026-01-01' : null),
      opts.nextDueDate ?? (paid ? '2026-02-01' : null),
      opts.intervalUnit ?? (paid ? 'month' : null),
      1,
      1
    )
  return Number(info.lastInsertRowid)
}

/** A wallet is needed before the paid form can be submitted (blockPaidWithoutMethods). */
function seedWalletMethod(): number {
  const info = db
    .prepare(
      `INSERT INTO wallet_methods (service_code, account_text, linked_card_id, created_at, updated_at)
       VALUES ('PAYPAL', 'me@example.com', NULL, datetime('now'), datetime('now'))`
    )
    .run()
  return Number(info.lastInsertRowid)
}

function seedPayment(subId: number): number {
  const info = db
    .prepare(
      `INSERT INTO payment_events (subscription_id, paid_at, amount_original, currency, amount_qar, note)
       VALUES (?, '2026-01-05', 10, 'QAR', 10, 'seed')`
    )
    .run(subId)
  return Number(info.lastInsertRowid)
}

/** The app's labels are not wired to their inputs with htmlFor/id, so find the
 *  field inside the label's own block — same element a user would click next to. */
function field(label: string): HTMLElement {
  const labelEl = screen.getByText(label, { selector: 'label' })
  const el = labelEl.closest('div')?.querySelector('input, select, textarea')
  if (!el) throw new Error(`No form field found for label "${label}"`)
  return el as HTMLElement
}

/** Mount a page on its real route so `useParams` resolves, like the app does. */
function renderAt(path: string, route: string, element: ReactElement) {
  return renderWithProviders(
    <Routes>
      <Route path={path} element={element} />
      {/* Navigation after save/delete still needs a match. */}
      <Route path="*" element={<div />} />
    </Routes>,
    { route }
  )
}

function row<T = Record<string, unknown>>(sql: string, ...params: unknown[]): T {
  return db.prepare(sql).get(...params) as T
}

function count(sql: string, ...params: unknown[]): number {
  return row<{ c: number }>(sql, ...params).c
}

describe('accounts scenarios', () => {
  it('creates an account through the form and persists the typed values', async () => {
    seedWalletMethod()
    const user = userEvent.setup()

    renderWithProviders(<NewSubscriptionPage />)
    await screen.findByText(L.newTitle)
    await screen.findByRole('button', { name: L.payPaid })

    await user.click(screen.getByRole('button', { name: L.payPaid }))
    await user.type(field(L.serviceName), 'Netflix Premium')
    await user.type(screen.getByPlaceholderText(L.websitePlaceholder), 'netflix.com')
    await user.type(field(L.holder), 'A friend')
    fireEvent.change(field(L.startDate), { target: { value: '2026-03-01' } })
    await user.type(field(L.amount), '49.99')

    await user.click(screen.getByRole('button', { name: L.save }))

    await waitFor(() => {
      expect(count('SELECT COUNT(*) AS c FROM subscriptions')).toBe(1)
    })
    const saved = row<{
      title: string
      billing_model: string
      amount_original: number
      currency_code: string
      amount_qar_snapshot: number
      start_date: string
      next_due_date: string
      website_url: string
      holder: string | null
      cancelled_at: string | null
    }>('SELECT * FROM subscriptions')
    expect(saved.title).toBe('Netflix Premium')
    expect(saved.billing_model).toBe('recurring')
    expect(saved.amount_original).toBeCloseTo(49.99)
    expect(saved.currency_code).toBe('QAR')
    expect(saved.amount_qar_snapshot).toBeCloseTo(49.99)
    expect(saved.start_date).toBe('2026-03-01')
    expect(saved.next_due_date).toBe('2026-04-01')
    expect(saved.website_url).toContain('netflix.com')
    expect(saved.holder).toBe('A friend')
    expect(saved.cancelled_at).toBeNull()
  })

  it('edits an existing account and saves the new value to the database', async () => {
    const id = seed({ title: 'Spotify', amount: 9.99, nextDueDate: '2026-02-15' })
    const user = userEvent.setup()

    renderAt('/sub/:id/edit', `/sub/${id}/edit`, <EditSubscriptionPage />)
    const amountInput = await screen.findByDisplayValue('9.99')

    await user.clear(amountInput)
    await user.type(amountInput, '19.99')
    await user.click(screen.getByRole('button', { name: L.save }))

    await waitFor(() => {
      const updated = row<{ amount_original: number }>(
        'SELECT amount_original FROM subscriptions WHERE id = ?',
        id
      )
      expect(updated.amount_original).toBeCloseTo(19.99)
    })
    const updated = row<{ title: string; next_due_date: string }>(
      'SELECT title, next_due_date FROM subscriptions WHERE id = ?',
      id
    )
    expect(updated.title).toBe('Spotify')
    // Changing only the amount must not silently move the due date.
    expect(updated.next_due_date).toBe('2026-02-15')
    // The change is also recorded in the audit trail.
    expect(
      count(
        "SELECT COUNT(*) AS c FROM subscription_audit_log WHERE subscription_id = ? AND field_name = 'amount_original'",
        id
      )
    ).toBe(1)
  })

  it('marks an account as deleted after confirming, and leaves it untouched when dismissed', async () => {
    const id = seed({ title: 'Netflix' })
    const user = userEvent.setup()

    renderAt('/sub/:id', `/sub/${id}`, <DetailPage />)
    await screen.findByRole('heading', { name: 'Netflix' })

    // Cancel path: dismiss the dialog first — nothing may change.
    await user.click(screen.getByRole('button', { name: L.markDeleted }))
    const dismissed = await screen.findByRole('dialog')
    await user.click(within(dismissed).getByRole('button', { name: L.cancel }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(
      row<{ cancelled_at: string | null }>(
        'SELECT cancelled_at FROM subscriptions WHERE id = ?',
        id
      ).cancelled_at
    ).toBeNull()

    // Now confirm it for real.
    await user.click(screen.getByRole('button', { name: L.markDeleted }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: L.deletedConfirmBtn }))

    await waitFor(() => {
      expect(
        row<{ cancelled_at: string | null }>(
          'SELECT cancelled_at FROM subscriptions WHERE id = ?',
          id
        ).cancelled_at
      ).not.toBeNull()
    })
    // The archived banner is shown to the user (title equals the dialog title).
    expect((await screen.findAllByText(L.deletedTitle)).length).toBeGreaterThan(0)
  })

  it('stops payment tracking while keeping the account row', async () => {
    const id = seed({ title: 'Netflix', amount: 10, nextDueDate: '2026-02-01' })
    const paymentId = seedPayment(id)
    const user = userEvent.setup()

    renderAt('/sub/:id', `/sub/${id}`, <DetailPage />)
    await screen.findByRole('heading', { name: 'Netflix' })

    await user.click(screen.getByRole('button', { name: L.stopPayBtn }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: L.stopPayConfirmBtn }))

    await waitFor(() => {
      expect(
        row<{ billing_model: string }>('SELECT billing_model FROM subscriptions WHERE id = ?', id)
          .billing_model
      ).toBe('free_account')
    })
    const stopped = row<{
      next_due_date: string | null
      end_date: string | null
      auto_renew: number
      interval_unit: string | null
      cancelled_at: string | null
    }>(
      'SELECT next_due_date, end_date, auto_renew, interval_unit, cancelled_at FROM subscriptions WHERE id = ?',
      id
    )
    expect(stopped.next_due_date).toBeNull()
    expect(stopped.end_date).toBeNull()
    expect(stopped.auto_renew).toBe(0)
    expect(stopped.interval_unit).toBeNull()
    expect(stopped.cancelled_at).toBeNull()
    expect(count('SELECT COUNT(*) AS c FROM subscriptions WHERE id = ?', id)).toBe(1)
    // The confirm dialog promises the history is kept, and it must stay visible.
    await screen.findByText(L.paymentsSectionHeading)
    expect(
      row<{ subscription_id: number }>(
        'SELECT subscription_id FROM payment_events WHERE id = ?',
        paymentId
      ).subscription_id
    ).toBe(id)
  })

  it('deletes the account and cascades its payments after confirmation', async () => {
    const id = seed({ title: 'Netflix' })
    seedPayment(id)
    const user = userEvent.setup()

    renderAt('/sub/:id', `/sub/${id}`, <DetailPage />)
    await screen.findByRole('heading', { name: 'Netflix' })

    await user.click(screen.getByRole('button', { name: L.delete }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(L.confirmDeleteTitle)).toBeTruthy()
    expect(within(dialog).getByText(L.confirmDeleteSub)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: L.delete }))

    await waitFor(() => {
      expect(count('SELECT COUNT(*) AS c FROM subscriptions WHERE id = ?', id)).toBe(0)
    })
    expect(count('SELECT COUNT(*) AS c FROM payment_events WHERE subscription_id = ?', id)).toBe(0)
  })

  it('merges a duplicate account into the keeper and moves its payments', async () => {
    const keeperId = seed({ title: 'Netflix', websiteUrl: 'netflix.com', amount: 10 })
    const duplicateId = seed({
      title: 'Netflix',
      websiteUrl: 'netflix.com',
      amount: 0,
      notes: 'family plan'
    })
    const paymentId = seedPayment(duplicateId)
    const user = userEvent.setup()

    renderAt('/sub/:id', `/sub/${keeperId}`, <DetailPage />)
    await screen.findByRole('heading', { name: 'Netflix' })
    await user.click(await screen.findByRole('button', { name: L.mergeIntoThis }))

    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: L.mergeConfirmBtn }))

    await waitFor(() => {
      expect(count('SELECT COUNT(*) AS c FROM subscriptions WHERE id = ?', duplicateId)).toBe(0)
    })
    expect(count('SELECT COUNT(*) AS c FROM subscriptions WHERE id = ?', keeperId)).toBe(1)
    // The payment now belongs to the keeper row.
    expect(
      row<{ subscription_id: number }>(
        'SELECT subscription_id FROM payment_events WHERE id = ?',
        paymentId
      ).subscription_id
    ).toBe(keeperId)
    expect(
      count('SELECT COUNT(*) AS c FROM payment_events WHERE subscription_id = ?', duplicateId)
    ).toBe(0)
    // Empty keeper fields are filled from the duplicate.
    expect(
      row<{ notes: string | null }>('SELECT notes FROM subscriptions WHERE id = ?', keeperId).notes
    ).toBe('family plan')
  })

  it('keeps the paid model and amount when a paid duplicate is merged into a free keeper', async () => {
    const keeperId = seed({
      title: 'Netflix',
      billingModel: 'free_account',
      amount: 0,
      websiteUrl: 'netflix.com'
    })
    const duplicateId = seed({
      title: 'Netflix',
      billingModel: 'recurring',
      amount: 50,
      websiteUrl: 'netflix.com'
    })
    const paymentId = seedPayment(duplicateId)
    const user = userEvent.setup()

    renderAt('/sub/:id', `/sub/${keeperId}`, <DetailPage />)
    await screen.findByRole('heading', { name: 'Netflix' })
    await user.click(await screen.findByRole('button', { name: L.mergeIntoThis }))

    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: L.mergeConfirmBtn }))

    await waitFor(() => {
      expect(count('SELECT COUNT(*) AS c FROM subscriptions WHERE id = ?', duplicateId)).toBe(0)
    })
    const keeper = row<{ billing_model: string; amount_original: number }>(
      'SELECT billing_model, amount_original FROM subscriptions WHERE id = ?',
      keeperId
    )
    expect(keeper.billing_model).toBe('recurring')
    expect(keeper.amount_original).toBeCloseTo(50)
    expect(
      row<{ subscription_id: number }>(
        'SELECT subscription_id FROM payment_events WHERE id = ?',
        paymentId
      ).subscription_id
    ).toBe(keeperId)
  })

  it('shows a required-name error and writes no row when the name is blank', async () => {
    const user = userEvent.setup()

    renderWithProviders(<NewSubscriptionPage />)
    await screen.findByRole('button', { name: L.payPaid })

    // Whitespace passes the browser's `required` check, so the app's own guard runs.
    await user.type(field(L.serviceName), '   ')
    await user.click(screen.getByRole('button', { name: L.save }))

    await screen.findByText(L.required)
    expect(count('SELECT COUNT(*) AS c FROM subscriptions')).toBe(0)
  })

  it('shows an invalid-number error and writes no row when the amount is not numeric', async () => {
    seedWalletMethod()
    const user = userEvent.setup()

    renderWithProviders(<NewSubscriptionPage />)
    await screen.findByRole('button', { name: L.payPaid })

    await user.click(screen.getByRole('button', { name: L.payPaid }))
    await user.type(field(L.serviceName), 'Netflix')
    await user.type(field(L.amount), 'abc')
    await user.click(screen.getByRole('button', { name: L.save }))

    await screen.findByText(L.invalidNumber)
    expect(count('SELECT COUNT(*) AS c FROM subscriptions')).toBe(0)
  })
})

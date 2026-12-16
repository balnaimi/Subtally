// @vitest-environment jsdom
/**
 * UI scenarios for the home dashboard: the attention list, marking an account
 * paid straight from it, and the monthly budget banner.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { HomePage } from '../src/renderer/src/pages/HomePage'

const EN = {
  markPaid: text('home.markPaid'),
  budgetTitle: text('budget.title'),
  actionsTitle: text('home.actionsTitle')
}

let db: TestDb

function seedOverdue(title: string, due: string, amount = 25): number {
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

/** A calendar day in the past, so the account is overdue. */
function daysAgo(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
})

afterEach(() => {
  cleanup()
  db.close()
})

describe('Home dashboard', () => {
  /** The attention panel, found by its heading so other panels cannot match. */
  async function attentionPanel(): Promise<HTMLElement> {
    const heading = await screen.findByText(EN.actionsTitle)
    const panel = heading.closest('section')
    if (!panel) throw new Error('attention panel not found')
    return panel
  }

  it('lists an overdue account in the attention panel', async () => {
    seedOverdue('Overdue plan', daysAgo(3))

    renderWithProviders(<HomePage />)

    // The same title also appears under «recently added», so scope the assertion
    // to the panel that is supposed to carry it.
    const panel = await attentionPanel()
    await waitFor(() => expect(within(panel).getByText('Overdue plan')).toBeTruthy())
    // …and it offers the quick action the user actually needs.
    expect(within(panel).getAllByRole('button', { name: EN.markPaid }).length).toBeGreaterThan(0)
  })

  it('records a payment from the attention panel and clears the account', async () => {
    const id = seedOverdue('Pay me now', daysAgo(2), 30)
    const user = userEvent.setup()

    renderWithProviders(<HomePage />)
    const panel = await attentionPanel()
    await waitFor(() => expect(within(panel).getByText('Pay me now')).toBeTruthy())
    await user.click(within(panel).getAllByRole('button', { name: EN.markPaid })[0])

    await waitFor(() => {
      const payments = db
        .prepare('SELECT COUNT(*) AS n FROM payment_events WHERE subscription_id = ?')
        .get(id) as { n: number }
      expect(payments.n).toBe(1)
    })
    // Marking paid moves the account's due date forward instead of leaving it overdue.
    const row = db
      .prepare('SELECT next_due_date AS d FROM subscriptions WHERE id = ?')
      .get(id) as { d: string }
    expect(row.d > daysAgo(0)).toBe(true)
  })

  it('shows the budget banner only once a limit is set', async () => {
    seedOverdue('Budgeted', daysAgo(0), 400)

    const first = renderWithProviders(<HomePage />)
    await attentionPanel()
    // No limit configured: the banner must stay away.
    expect(screen.queryByText(EN.budgetTitle)).toBeNull()
    first.unmount()
    cleanup()

    db.prepare(
      `INSERT INTO settings (key, value) VALUES ('monthly_budget_limit', '100')
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run()

    renderWithProviders(<HomePage />)
    await screen.findByText(EN.budgetTitle)

    // 400 due against a 100 cap must be reported as over budget, not silently kept.
    await waitFor(() => {
      expect(screen.getByText(/Over budget by/)).toBeTruthy()
    })
  })
})

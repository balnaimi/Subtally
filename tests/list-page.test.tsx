// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { SubscriptionsListPage } from '../src/renderer/src/pages/SubscriptionsListPage'

const EN = {
  search: text('accounts.searchPlaceholder'),
  markPaid: text('home.markPaid'),
  noResults: text('accounts.noSearchResults')
}

let db: TestDb

function seedAccount(title: string, nextDue: string, amount = 10): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions (title, billing_model, amount_original, currency_code, next_due_date, start_date, created_at, updated_at)
       VALUES (?, 'recurring', ?, 'USD', ?, '2026-01-01', datetime('now'), datetime('now'))`
    )
    .run(title, amount, nextDue)
  return Number(info.lastInsertRowid)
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

describe('accounts list', () => {
  it('filters rows as the user types in the search box', async () => {
    seedAccount('Netflix', '2026-01-05')
    seedAccount('Spotify', '2026-02-05')
    const user = userEvent.setup()

    renderWithProviders(<SubscriptionsListPage />)
    await screen.findByText('Netflix')
    expect(screen.getByText('Spotify')).toBeTruthy()

    await user.type(screen.getByPlaceholderText(EN.search), 'netf')

    await waitFor(() => {
      expect(screen.getByText('Netflix')).toBeTruthy()
      expect(screen.queryByText('Spotify')).toBeNull()
    })
  })

  it('shows the empty-search message when nothing matches', async () => {
    seedAccount('Netflix', '2026-01-05')
    const user = userEvent.setup()

    renderWithProviders(<SubscriptionsListPage />)
    await screen.findByText('Netflix')

    await user.type(screen.getByPlaceholderText(EN.search), 'zzzz')

    await screen.findByText(EN.noResults)
  })

  it('records a payment and advances the due date when Mark paid is clicked', async () => {
    const id = seedAccount('Netflix', '2026-01-05')
    const user = userEvent.setup()

    renderWithProviders(<SubscriptionsListPage />)
    await screen.findByText('Netflix')

    await user.click(screen.getByRole('button', { name: EN.markPaid }))

    await waitFor(() => {
      const payments = db
        .prepare('SELECT COUNT(*) AS c FROM payment_events WHERE subscription_id = ?')
        .get(id) as { c: number }
      expect(payments.c).toBe(1)
    })
    const row = db.prepare('SELECT next_due_date FROM subscriptions WHERE id = ?').get(id) as {
      next_due_date: string
    }
    expect(row.next_due_date).toBe('2026-02-05')
  })
})

describe('deep links into the list', () => {
  it('starts on the due-soon filter when a reminder notification opened it', async () => {
    // An overdue account and one far in the future.
    seedAccount('Overdue account', '2020-01-01')
    seedAccount('Distant account', '2099-01-01')

    renderWithProviders(<SubscriptionsListPage />, { route: '/accounts?status=dueSoon' })

    // The chip is applied on open, so the far-future account is filtered out.
    await screen.findByText('Overdue account')
    await waitFor(() => {
      expect(screen.queryByText('Distant account')).toBeNull()
    })
    const chip = await screen.findByRole('button', { name: text('list.filterStatusDueSoon') })
    expect(chip.className).toContain('chip-active')
  })

  it('opens the trash tab from a deep link', async () => {
    renderWithProviders(<SubscriptionsListPage />, { route: '/accounts?tab=trash' })

    await screen.findByText(text('trash.empty'))
    const chip = screen.getByRole('button', { name: text('trash.tab') })
    expect(chip.className).toContain('chip-active')
  })
})

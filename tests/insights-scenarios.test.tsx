// @vitest-environment jsdom
/**
 * UI scenarios for the insights analytics: the rolling forecast, the dormant
 * list, and setting a per-category monthly cap from the panel.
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
import { InsightsPage } from '../src/renderer/src/pages/InsightsPage'
import { categoryBudgetSettingKey } from '../src/renderer/src/lib/insightsExtra'

const EN = {
  forecastTitle: text('insights.forecastTitle'),
  forecastEmpty: text('insights.forecastEmpty'),
  forecastTotal: text('insights.forecastTotal'),
  dormantTitle: text('insights.dormantTitle'),
  dormantEmpty: text('insights.dormantEmpty'),
  dormantNeverPaid: text('insights.dormantNeverPaid'),
  duplicatesTitle: text('insights.duplicatesTitle'),
  duplicatesEmpty: text('insights.duplicatesEmpty'),
  duplicatesOpen: text('insights.duplicatesOpen'),
  budgetTitle: text('insights.categoryBudgetTitle'),
  budgetNone: text('insights.categoryBudgetNone'),
  budgetLimitLabel: text('insights.categoryBudgetLimitLabel'),
  save: text('common.save'),
  details: text('common.details')
}

let db: TestDb

/** A day in the current month, so "due this month" is deterministic. */
function thisMonthDay(day: number): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(day)}`
}

function monthsAgo(months: number): string {
  const d = new Date()
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
  const shifted = new Date(day)
  shifted.setMonth(shifted.getMonth() - months)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${shifted.getFullYear()}-${pad(shifted.getMonth() + 1)}-01`
}

function seedCategory(name: string): number {
  db.prepare('INSERT INTO categories (name, sort_order) VALUES (?, 0)').run(name)
  return Number((db.prepare('SELECT id FROM categories WHERE name = ?').get(name) as { id: number }).id)
}

function seedAccount(opts: {
  title: string
  due: string
  amount?: number
  categoryId?: number | null
  autoRenew?: number
  model?: string
  intervalUnit?: string
  intervalCount?: number
  site?: string | null
  accountLabel?: string | null
}): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (title, category_id, billing_model, interval_unit, interval_count, auto_renew,
          amount_original, currency_code, amount_qar_snapshot, website_url, account_label,
          next_due_date, start_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'QAR', ?, ?, ?, ?, '2020-01-01', datetime('now'), datetime('now'))`
    )
    .run(
      opts.title,
      opts.categoryId ?? null,
      opts.model ?? 'recurring',
      opts.intervalUnit ?? 'month',
      opts.intervalCount ?? 1,
      opts.autoRenew ?? 1,
      opts.amount ?? 50,
      opts.amount ?? 50,
      opts.site ?? null,
      opts.accountLabel ?? null,
      opts.due
    )
  return Number(info.lastInsertRowid)
}

function seedPayment(subscriptionId: number, paidAt: string): void {
  db.prepare(
    `INSERT INTO payment_events (subscription_id, paid_at, amount_original, currency, amount_qar)
     VALUES (?, ?, 50, 'QAR', 50)`
  ).run(subscriptionId, paidAt)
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

describe('Insights analytics panels', () => {
  it('projects the next twelve months and names the heaviest month', async () => {
    seedAccount({ title: 'Monthly plan', due: thisMonthDay(5), amount: 100 })
    seedAccount({ title: 'Yearly plan', due: thisMonthDay(6), amount: 1200, intervalUnit: 'year' })

    renderWithProviders(<InsightsPage />)

    await screen.findByText(EN.forecastTitle)
    const panel = screen.getByText(EN.forecastTitle).closest('section') as HTMLElement

    // 12 monthly payments of 100 plus one yearly payment of 1200 in the first month.
    await waitFor(() => {
      expect(within(panel).getByText(EN.forecastTotal)).toBeTruthy()
    })
    // Shown in the panel header and in the total card.
    expect(within(panel).getAllByText('2,400.00 QAR').length).toBeGreaterThan(0)
    expect(within(panel).getByText(text('insights.forecastPeak'))).toBeTruthy()
    expect(within(panel).getByText(text('insights.forecastLightest'))).toBeTruthy()
    expect(screen.queryByText(EN.forecastEmpty)).toBeNull()
  })

  it('says so plainly when nothing is due in the next year', async () => {
    seedAccount({ title: 'Cancelled', due: thisMonthDay(5), model: 'recurring' })
    db.prepare('UPDATE subscriptions SET cancelled_at = datetime(\'now\')').run()

    renderWithProviders(<InsightsPage />)
    await screen.findByText(EN.forecastEmpty)
  })

  it('lists an account that still renews but has not been paid for months', async () => {
    const dormant = seedAccount({ title: 'Forgotten tool', due: thisMonthDay(9) })
    seedPayment(dormant, monthsAgo(9))
    const fresh = seedAccount({ title: 'Active tool', due: thisMonthDay(10) })
    seedPayment(fresh, monthsAgo(1))
    seedAccount({ title: 'Never paid', due: thisMonthDay(11) })

    renderWithProviders(<InsightsPage />)
    await screen.findByText(EN.dormantTitle)
    const panel = screen.getByText(EN.dormantTitle).closest('section') as HTMLElement

    await waitFor(() => {
      expect(within(panel).getByText('Forgotten tool')).toBeTruthy()
    })
    // A recent payment means it is not dormant.
    expect(within(panel).queryByText('Active tool')).toBeNull()
    // An account with no payment at all is reported, and labelled as such.
    expect(within(panel).getByText('Never paid')).toBeTruthy()
    expect(within(panel).getAllByText(EN.dormantNeverPaid).length).toBeGreaterThan(0)
  })

  it('saves a per-category monthly cap from the panel', async () => {
    const categoryId = seedCategory('Streaming')
    seedAccount({ title: 'Netflix', due: thisMonthDay(3), amount: 100, categoryId })
    const user = userEvent.setup()

    renderWithProviders(<InsightsPage />)
    await screen.findByText(EN.budgetTitle)
    const panel = screen.getByText(EN.budgetTitle).closest('section') as HTMLElement

    // One row per category, so a limit can be set before anything is due.
    await waitFor(() => {
      expect(within(panel).getByText('Streaming')).toBeTruthy()
    })

    const input = within(panel).getByLabelText(EN.budgetLimitLabel) as HTMLInputElement
    expect(input.value).toBe('')
    await user.type(input, '250')
    await user.click(within(panel).getByRole('button', { name: EN.save }))

    await waitFor(() => {
      const row = db
        .prepare('SELECT value FROM settings WHERE key = ?')
        .get(categoryBudgetSettingKey(categoryId)) as { value: string } | undefined
      expect(row?.value).toBe('250')
    })
    // Over/under feedback appears once a cap exists.
    // 250 cap against 100 due leaves 150.
    await waitFor(() => {
      expect(within(panel).getByText(/150\.00 QAR/)).toBeTruthy()
    })
  })

  it('shows the empty state when there are no categories', async () => {
    renderWithProviders(<InsightsPage />)
    await screen.findByText(EN.budgetTitle)
    expect(screen.getByText(EN.budgetNone)).toBeTruthy()
    expect(screen.queryByLabelText(EN.budgetLimitLabel)).toBeNull()
  })
})

describe('Possible double payments report', () => {
  it('groups two rows for the same service and lists every account in the group', async () => {
    seedAccount({ title: 'Netflix', due: thisMonthDay(4), site: 'https://www.netflix.com', amount: 40 })
    seedAccount({ title: 'Netflix', due: thisMonthDay(20), site: 'netflix.com', amount: 40 })
    seedAccount({ title: 'Spotify', due: thisMonthDay(6), site: 'spotify.com' })

    renderWithProviders(<InsightsPage />)
    await screen.findByText(EN.duplicatesTitle)
    const panel = screen.getByText(EN.duplicatesTitle).closest('section') as HTMLElement

    await waitFor(() => {
      // The group heading plus one entry per account, so at least two mentions.
      expect(within(panel).getAllByText('Netflix').length).toBeGreaterThanOrEqual(2)
    })
    expect(within(panel).getAllByRole('button', { name: EN.duplicatesOpen })).toHaveLength(2)
    // An unrelated service must not be swept into the group.
    expect(within(panel).queryByText('Spotify')).toBeNull()
  })

  it('says so plainly when nothing looks duplicated', async () => {
    seedAccount({ title: 'Netflix', due: thisMonthDay(4), site: 'netflix.com' })
    seedAccount({ title: 'Spotify', due: thisMonthDay(6), site: 'spotify.com' })

    renderWithProviders(<InsightsPage />)
    await screen.findByText(EN.duplicatesTitle)
    await screen.findByText(EN.duplicatesEmpty)
  })
})

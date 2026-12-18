// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { enUS } from 'date-fns/locale'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { YearSummaryTab } from '../src/renderer/src/components/insights/YearSummaryTab'

let db: TestDb

function seedYear(): void {
  db.prepare(
    `INSERT INTO subscriptions
       (id, title, billing_model, amount_original, currency_code, created_at, updated_at)
     VALUES (1, 'Netflix', 'recurring', 50, 'QAR', datetime('now'), datetime('now')),
            (2, 'Spotify', 'recurring', 20, 'QAR', datetime('now'), datetime('now'))`
  ).run()
  db.prepare(
    `INSERT INTO payment_events
       (subscription_id, paid_at, amount_original, currency, amount_qar)
     VALUES (1, '2026-01-05', 50, 'QAR', 50),
            (1, '2026-02-05', 50, 'QAR', 50),
            (2, '2026-02-10', 20, 'QAR', 20)`
  ).run()
}

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
  seedYear()
})

afterEach(async () => {
  cleanup()
  await new Promise((resolve) => setTimeout(resolve, 0))
  db.close()
})

describe('YearSummaryTab', () => {
  it('shows a year overview with totals, top accounts and monthly rows', async () => {
    renderWithProviders(
      <YearSummaryTab
        years={[{ year: '2026', total: 120 }]}
        primaryCode="QAR"
        locale="en"
        dateLocale={enUS}
      />
    )

    await screen.findByText('2026 in review')
    expect(screen.getByText('120.00 QAR')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()
    expect(screen.getByText('Netflix')).toBeTruthy()
    expect(screen.getAllByText('February 2026').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText(text('insights.yearNoPriceChanges'))).toBeTruthy()
  })

  it('reports the saved PDF path', async () => {
    installApi(db, {
      saveReportPdf: async () => ({ ok: true as const, path: '/tmp/subtally-annual-2026.pdf' })
    })
    renderWithProviders(
      <YearSummaryTab
        years={[{ year: '2026', total: 120 }]}
        primaryCode="QAR"
        locale="en"
        dateLocale={enUS}
      />
    )

    await screen.findByText('2026 in review')
    fireEvent.click(screen.getByRole('button', { name: text('insights.yearSavePdf') }))
    await screen.findByText('Saved to /tmp/subtally-annual-2026.pdf')
  })
})

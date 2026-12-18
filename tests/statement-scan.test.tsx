// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { StatementScanSection } from '../src/renderer/src/components/settings/StatementScanSection'

let db: TestDb

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
  db.prepare(
    `INSERT INTO subscriptions
       (title, website_url, billing_model, amount_original, currency_code, created_at, updated_at)
     VALUES ('Netflix', 'https://netflix.com', 'recurring', 49, 'QAR', datetime('now'), datetime('now'))`
  ).run()
})

afterEach(async () => {
  cleanup()
  await new Promise((resolve) => setTimeout(resolve, 0))
  db.close()
})

function chooseFile(input: HTMLInputElement, file: File): void {
  fireEvent.change(input, { target: { files: [file] } })
}

describe('StatementScanSection', () => {
  it('finds repeating merchants and labels a possible account match', async () => {
    const csv =
      'Date,Description,Amount\n' +
      '2026-01-05,NETFLIX.COM 1234,-49.00\n' +
      '2026-02-05,NETFLIX.COM 5678,-49.00\n' +
      '2026-03-05,NETFLIX.COM 7890,-49.00\n' +
      '2026-01-10,GROCERY STORE,-120.00\n' +
      '2026-02-10,GROCERY STORE,-310.00\n'
    const file = new File([csv], 'statement.csv', { type: 'text/csv' })
    const { container } = renderWithProviders(<StatementScanSection />)

    chooseFile(container.querySelector('input[type="file"]') as HTMLInputElement, file)

    await screen.findByText(/Recurring charges: 1/)
    expect(screen.getByText(/Possible match: Netflix/)).toBeTruthy()
    expect(screen.getByText(/NETFLIX\.COM 7890/)).toBeTruthy()
    expect(screen.queryByText('GROCERY STORE')).toBeNull()
  })

  it('shows a readable error for an unsupported file', async () => {
    const file = new File(['a,b\n1,2'], 'unknown.csv', { type: 'text/csv' })
    const { container } = renderWithProviders(<StatementScanSection />)
    chooseFile(container.querySelector('input[type="file"]') as HTMLInputElement, file)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain(text('statementScan.errorUnsupported'))
  })
})

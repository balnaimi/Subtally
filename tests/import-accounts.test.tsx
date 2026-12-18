// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { ImportAccountsSection } from '../src/renderer/src/components/settings/ImportAccountsSection'

let db: TestDb

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
})

afterEach(async () => {
  cleanup()
  await new Promise((resolve) => setTimeout(resolve, 0))
  db.close()
})

function chooseFile(input: HTMLInputElement, file: File): void {
  fireEvent.change(input, { target: { files: [file] } })
}

describe('ImportAccountsSection', () => {
  it('imports Chrome password CSVs as free accounts and ignores passwords', async () => {
    db.prepare(
      `INSERT INTO subscriptions
         (title, website_url, account_label, billing_model, amount_original, currency_code,
          created_at, updated_at)
       VALUES ('Existing', 'https://example.org', 'old@example.org', 'free_account', 0, 'QAR',
               datetime('now'), datetime('now'))`
    ).run()

    const csv =
      'name,url,username,password,note\n' +
      'GitHub,https://github.com,me@example.com,super-secret,"Work, repos"\n' +
      'Forum,https://forum.example.org,alice,another-secret,\n' +
      'Existing,https://example.org,old@example.org,ignored,old\n'
    const file = new File([csv], 'passwords.csv', { type: 'text/csv' })

    const { container } = renderWithProviders(<ImportAccountsSection />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    chooseFile(input, file)

    await screen.findByText('Ready to import: 2')
    fireEvent.click(screen.getByRole('button', { name: text('accountImport.importButton') }))

    await screen.findByText(/Imported 2 accounts/)
    const rows = db
      .prepare(
        `SELECT title, website_url, account_label, login_username, notes, billing_model,
                amount_original, currency_code
         FROM subscriptions
         ORDER BY title`
      )
      .all() as Array<Record<string, unknown>>

    expect(rows).toHaveLength(3)
    expect(rows.find((row) => row.title === 'Existing')).toBeTruthy()
    expect(rows.find((row) => row.title === 'GitHub')).toMatchObject({
      website_url: 'https://github.com',
      account_label: 'me@example.com',
      login_username: null,
      notes: 'Work, repos',
      billing_model: 'free_account',
      amount_original: 0,
      currency_code: 'QAR'
    })
    expect(rows.find((row) => row.title === 'Forum')).toMatchObject({
      login_username: 'alice',
      account_label: null
    })
    expect(JSON.stringify(rows)).not.toContain('super-secret')
  })

  it('shows a readable error for an unsupported CSV', async () => {
    const file = new File(['first,second\none,two'], 'unknown.csv', { type: 'text/csv' })
    const { container } = renderWithProviders(<ImportAccountsSection />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    chooseFile(input, file)

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain(text('accountImport.errorUnsupported'))
    )
  })
})

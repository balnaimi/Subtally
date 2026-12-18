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
import { ReviewPage } from '../src/renderer/src/pages/ReviewPage'
import { toLocalIsoDate } from '../src/shared/date'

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

function seed(title: string, model: 'free_account' | 'recurring'): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (title, billing_model, amount_original, currency_code, amount_qar_snapshot,
          interval_unit, interval_count, auto_renew, created_at, updated_at)
       VALUES (?, ?, ?, 'QAR', ?, ?, 1, ?, datetime('now'), datetime('now'))`
    )
    .run(
      title,
      model,
      model === 'free_account' ? 0 : 50,
      model === 'free_account' ? 0 : 50,
      model === 'free_account' ? null : 'month',
      model === 'recurring' ? 1 : 0
    )
  return Number(info.lastInsertRowid)
}

function row<T>(sql: string, ...params: unknown[]): T {
  return db.prepare(sql).get(...params) as T
}

describe('ReviewPage', () => {
  it('reviews free and paid accounts, persists decisions and shows a session summary', async () => {
    const freeId = seed('Alpha Free', 'free_account')
    const paidId = seed('Beta Paid', 'recurring')

    renderWithProviders(<ReviewPage />)
    await screen.findByText('Alpha Free')

    expect(screen.queryByRole('button', { name: text('review.cancelSubscription') })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: text('review.keep') }))

    await screen.findByText('Beta Paid')
    await waitFor(() => {
      expect(
        row<{ reviewed_at: string | null }>(
          'SELECT reviewed_at FROM subscriptions WHERE id = ?',
          freeId
        ).reviewed_at
      ).toBe(toLocalIsoDate())
    })

    fireEvent.click(screen.getByRole('button', { name: text('review.pause') }))
    await screen.findByText(text('review.doneTitle'))

    const paid = row<{ paused_at: string | null; reviewed_at: string | null }>(
      'SELECT paused_at, reviewed_at FROM subscriptions WHERE id = ?',
      paidId
    )
    expect(paid.paused_at).not.toBeNull()
    expect(paid.reviewed_at).toBe(toLocalIsoDate())
  })

  it('asks for confirmation before cancelling a paid subscription', async () => {
    const id = seed('Gamma Paid', 'recurring')

    renderWithProviders(<ReviewPage />)
    await screen.findByText('Gamma Paid')
    fireEvent.click(screen.getByRole('button', { name: text('review.cancelSubscription') }))
    expect(screen.getByText(text('review.cancelConfirmTitle'))).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: text('review.cancelConfirmButton') }))

    await screen.findByText(text('review.doneTitle'))
    await waitFor(() => {
      expect(
        row<{ cancelled_at: string | null }>(
          'SELECT cancelled_at FROM subscriptions WHERE id = ?',
          id
        ).cancelled_at
      ).not.toBeNull()
    })
  })
})

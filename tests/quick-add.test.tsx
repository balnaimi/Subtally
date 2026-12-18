// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { Route, Routes, useLocation } from 'react-router-dom'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { NewSubscriptionPage } from '../src/renderer/src/pages/NewSubscriptionPage'
import { AccountsHeader } from '../src/renderer/src/components/accounts-list/AccountsHeader'

let db: TestDb

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('offline')
    })
  )
})

afterEach(async () => {
  cleanup()
  await new Promise((resolve) => setTimeout(resolve, 0))
  db.close()
  vi.unstubAllGlobals()
})

function LocationProbe() {
  const location = useLocation()
  return <p data-testid="location">{location.pathname + location.search}</p>
}

describe('quick-add prefill', () => {
  it('prefills the new-account form from clipboard query parameters', async () => {
    renderWithProviders(<NewSubscriptionPage />, {
      route: '/new?title=Netflix&website=www.netflix.com%2Fbrowse'
    })

    await screen.findByDisplayValue('Netflix')
    expect(screen.getByDisplayValue('www.netflix.com/browse')).toBeTruthy()
  })

  it('reads a copied link from the account header and opens the prefilled form', async () => {
    installApi(db, { readClipboard: async () => 'https://www.netflix.com/browse' })
    renderWithProviders(
      <Routes>
        <Route path="/accounts" element={<AccountsHeader pageTab="active" onSetTab={() => {}} />} />
        <Route path="/new" element={<LocationProbe />} />
      </Routes>,
      { route: '/accounts' }
    )

    fireEvent.click(screen.getByRole('button', { name: text('accounts.addFromClipboard') }))
    const location = (await screen.findByTestId('location')).textContent ?? ''
    const query = new URLSearchParams(location.split('?')[1] ?? '')
    expect(location.startsWith('/new?')).toBe(true)
    expect(query.get('title')).toBe('Netflix')
    expect(query.get('website')).toBe('www.netflix.com/browse')
  })
})

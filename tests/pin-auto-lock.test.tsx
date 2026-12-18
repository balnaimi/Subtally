// @vitest-environment jsdom
import { useEffect, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { PinGate } from '../src/renderer/src/components/PinGate'
import { markSkipNextPinLock } from '../src/renderer/src/lib/pinSession'

function Counter() {
  const [count, setCount] = useState(0)
  useEffect(() => {
    return () => {
      sessionStorage.setItem('subtally-test-unmounted', '1')
    }
  }, [])
  return (
    <div>
      <p>Count: {count}</p>
      <button type="button" onClick={() => setCount((value) => value + 1)}>
        Increment
      </button>
    </div>
  )
}

let db: TestDb

beforeEach(async () => {
  db = createTestDb()
  installApi(db, {
    pinStatus: async () => ({ enabled: true, hasPin: true }),
    verifyPin: async () => true
  })
  await setLanguage('en')
  sessionStorage.clear()
  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('pin_enabled', '1'), ('pin_auto_lock_minutes', '1')"
  ).run()
  markSkipNextPinLock()
})

afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  sessionStorage.clear()
  await new Promise((resolve) => setTimeout(resolve, 0))
  db.close()
})

describe('PinGate idle auto-lock', () => {
  it('locks after the idle window, preserves the screen, and unlocks with the PIN', async () => {
    vi.useFakeTimers()
    renderWithProviders(
      <PinGate>
        <Counter />
      </PinGate>
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(screen.getByText('Count: 0')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Increment' }))
    expect(screen.getByText('Count: 1')).toBeTruthy()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })
    await act(async () => {
      await Promise.resolve()
    })

    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeTruthy()
    fireEvent.change(within(dialog).getByLabelText(text('pin.title')), {
      target: { value: '123456' }
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: text('pin.unlock') }))
    })

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('Count: 1')).toBeTruthy()
    expect(sessionStorage.getItem('subtally-test-unmounted')).toBeNull()
  })
})

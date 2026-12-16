// @vitest-environment jsdom
/**
 * Incremental list rendering.
 *
 * A long accounts list must not put thousands of rows in the DOM, but it also
 * must not hide rows the user already scrolled past. These tests cover both the
 * paging and the "grown window resets when the list changes" rule.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useIncrementalRows } from '../src/renderer/src/hooks/useIncrementalRows'

interface FakeObserver {
  callback: IntersectionObserverCallback
  observe: () => void
  disconnect: () => void
}

let observers: FakeObserver[] = []
let originalObserver: typeof IntersectionObserver | undefined

class FakeIntersectionObserver {
  callback: IntersectionObserverCallback
  observe = (): void => {}
  disconnect = (): void => {}
  unobserve = (): void => {}
  takeRecords = (): IntersectionObserverEntry[] => []
  root = null
  rootMargin = ''
  thresholds: ReadonlyArray<number> = []

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    observers.push(this as unknown as FakeObserver)
  }
}

function Probe({ items, pageSize = 3 }: { items: number[]; pageSize?: number }) {
  const { visible, hasMore, shown, total, loadMore, sentinelRef } = useIncrementalRows(
    items,
    pageSize
  )
  return (
    <div>
      <span data-testid="counts">{`${shown}/${total}`}</span>
      <span data-testid="has-more">{String(hasMore)}</span>
      <ul>
        {visible.map((n) => (
          <li key={n}>{`row ${n}`}</li>
        ))}
      </ul>
      <button type="button" onClick={loadMore}>
        more
      </button>
      <div ref={sentinelRef} data-testid="sentinel" />
    </div>
  )
}

beforeEach(() => {
  observers = []
  originalObserver = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = FakeIntersectionObserver as unknown as typeof IntersectionObserver
})

afterEach(() => {
  cleanup()
  if (originalObserver) globalThis.IntersectionObserver = originalObserver
  else delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver
})

describe('useIncrementalRows', () => {
  it('renders only the first page of a long list', () => {
    render(<Probe items={[1, 2, 3, 4, 5, 6, 7]} />)
    expect(screen.getByTestId('counts').textContent).toBe('3/7')
    expect(screen.getByTestId('has-more').textContent).toBe('true')
    expect(screen.queryByText('row 4')).toBeNull()
  })

  it('renders everything when the list already fits on one page', () => {
    render(<Probe items={[1, 2]} />)
    expect(screen.getByTestId('counts').textContent).toBe('2/2')
    expect(screen.getByTestId('has-more').textContent).toBe('false')
    expect(screen.getByText('row 2')).toBeTruthy()
  })

  it('grows the window on demand without dropping earlier rows', async () => {
    const user = userEvent.setup()
    render(<Probe items={[1, 2, 3, 4, 5]} />)

    await user.click(screen.getByRole('button', { name: 'more' }))
    expect(screen.getByTestId('counts').textContent).toBe('5/5')
    // The rows from the first page are still there.
    expect(screen.getByText('row 1')).toBeTruthy()
    expect(screen.getByText('row 5')).toBeTruthy()
    expect(screen.getByTestId('has-more').textContent).toBe('false')
  })

  it('loads the next page when the sentinel scrolls into view', () => {
    render(<Probe items={[1, 2, 3, 4, 5, 6]} />)
    expect(screen.getByTestId('counts').textContent).toBe('3/6')

    const observer = observers.at(-1)
    expect(observer).toBeDefined()
    act(() => {
      observer?.callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver
      )
    })

    expect(screen.getByTestId('counts').textContent).toBe('6/6')
  })

  it('goes back to the first page when the list is replaced', async () => {
    const { rerender } = render(<Probe items={[1, 2, 3, 4, 5]} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'more' }))
    expect(screen.getByTestId('counts').textContent).toBe('5/5')

    // A new search result must start from the top, not inherit the old window.
    rerender(<Probe items={[9, 8, 7]} />)
    expect(screen.getByTestId('counts').textContent).toBe('3/3')
  })
})

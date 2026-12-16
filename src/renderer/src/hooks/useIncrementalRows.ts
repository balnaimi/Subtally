import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'

/**
 * Keeps a long list's DOM small by rendering it in pages.
 *
 * Deliberately *not* fixed-height virtualisation: account rows vary in height
 * (tags wrap, notes appear), so a computed window would misplace rows. This grows
 * the rendered slice as the user scrolls instead — the scrollbar never jumps and
 * nothing the user scrolled past disappears.
 *
 * With no `IntersectionObserver` (jsdom, or an old runtime) everything is
 * rendered at once, which keeps tests and small lists exactly as they were.
 */
export function useIncrementalRows<T>(
  items: T[],
  pageSize = 50
): {
  visible: T[]
  hasMore: boolean
  /** How many rows are currently rendered. */
  shown: number
  total: number
  /** Renders the next page. Used by the sentinel and by tests. */
  loadMore: () => void
  /** Attach to the element that should trigger the next page when scrolled to. */
  sentinelRef: RefObject<HTMLDivElement | null>
} {
  const total = items.length
  const [window, setWindow] = useState(pageSize)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  const supported = typeof IntersectionObserver !== 'undefined'
  const limit = supported ? window : total
  const visible = useMemo(() => items.slice(0, limit), [items, limit])

  const loadMore = useCallback(() => {
    setWindow((current) => (current >= items.length ? current : current + pageSize))
  }, [items.length, pageSize])

  // A new filter/search must not inherit the previous list's window size.
  useEffect(() => {
    setWindow(pageSize)
  }, [items, pageSize])

  useEffect(() => {
    if (!supported) return
    const node = sentinelRef.current
    if (!node || limit >= total) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore()
      },
      { rootMargin: '400px 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [supported, limit, total, loadMore])

  return { visible, hasMore: limit < total, shown: visible.length, total, loadMore, sentinelRef }
}

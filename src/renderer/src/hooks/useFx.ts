import { useCallback, useRef, useState } from 'react'
import { fetchFxRates, mergeUsdRates, BUILTIN_FX_RATES, type UsdBasedRates } from '../lib/fx'
import { getSetting, setSetting } from '../db/repo'
import type { FxState } from '../lib/fxState'

const CACHE_KEY = 'fx_rates_cache'
const OVERRIDES_KEY = 'fx_overrides_json'

/** Rates older than this are refreshed in the background on first use. */
const MAX_CACHE_AGE_MS = 12 * 60 * 60 * 1000

async function readOverrides(): Promise<Record<string, number> | null> {
  const raw = await getSetting(OVERRIDES_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Record<string, number>
  } catch {
    return null
  }
}

function isStale(fetchedAt: string | null): boolean {
  if (!fetchedAt) return true
  const at = Date.parse(fetchedAt)
  if (!Number.isFinite(at)) return true
  return Date.now() - at > MAX_CACHE_AGE_MS
}

/**
 * FX rates for the renderer.
 *
 * Built-in rates are only a bootstrap: the cache is refreshed in the background
 * whenever it is missing or older than `MAX_CACHE_AGE_MS`, so budget and cash-flow
 * totals are not computed from months-old (or hardcoded) rates.
 */
export function useFxManager() {
  const [fx, setFx] = useState<FxState>({
    usdRates: { ...BUILTIN_FX_RATES },
    fetchedAt: null,
    overrides: null,
    hasLiveFxCache: false
  })
  const refreshingRef = useRef(false)

  const hydrate = useCallback(async () => {
    const cacheRaw = await getSetting(CACHE_KEY)
    const overrides = await readOverrides()
    let usdRates: UsdBasedRates = { ...BUILTIN_FX_RATES }
    let fetchedAt: string | null = null
    let hasLiveFxCache = false
    if (cacheRaw) {
      try {
        const parsed = JSON.parse(cacheRaw) as { rates: UsdBasedRates; fetchedAt: string }
        usdRates = mergeUsdRates(parsed.rates)
        fetchedAt = parsed.fetchedAt
        hasLiveFxCache = true
      } catch {
        /* keep built-ins only */
      }
    }
    setFx({ usdRates, fetchedAt, overrides, hasLiveFxCache })

    if (isStale(fetchedAt) && !refreshingRef.current) {
      refreshingRef.current = true
      void (async () => {
        try {
          const data = await fetchFxRates()
          const merged = mergeUsdRates(data.rates)
          await setSetting(CACHE_KEY, JSON.stringify({ rates: merged, fetchedAt: data.fetchedAt }))
          setFx((prev) => ({
            ...prev,
            usdRates: merged,
            fetchedAt: data.fetchedAt,
            hasLiveFxCache: true
          }))
        } catch {
          /* offline: keep whatever we already have */
        } finally {
          refreshingRef.current = false
        }
      })()
    }
  }, [])

  const refresh = useCallback(async () => {
    const data = await fetchFxRates()
    const overrides = await readOverrides()
    const merged = mergeUsdRates(data.rates)
    await setSetting(CACHE_KEY, JSON.stringify({ rates: merged, fetchedAt: data.fetchedAt }))
    setFx({
      usdRates: merged,
      fetchedAt: data.fetchedAt,
      overrides,
      hasLiveFxCache: true
    })
  }, [])

  return { fx, hydrate, refresh }
}

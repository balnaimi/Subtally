import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  getPrimaryCurrencyCode,
  getSetting,
  batchUpdateSubscriptionQarSnapshots,
  loadCategories,
  loadCategoryBudgetLimits,
  loadLastPaymentDates,
  loadPriceChanges,
  type PriceChangeRow,
  loadPaymentHistoryByMonth,
  loadPaymentHistoryByYear,
  loadPaymentHistoryDetails,
  loadSubscriptionsForCashflow,
  setCategoryBudgetLimit,
  type PaymentHistoryDetailRow,
  statsSummary,
  type SubscriptionListRow
} from '../../db/repo'
import type { Category } from '../../types'
import { useFxManager } from '../../hooks/useFx'
import {
  amountToPrimaryFromUsdBase,
  mergeRatesFromCacheJson,
  type UsdBasedRates
} from '../../lib/fx'
import type { MainTab } from './helpers'

/** Loads and owns every data source the insights tabs render. */
export function useInsightsData(tab: MainTab) {
  const { t } = useTranslation()
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof statsSummary>> | null>(null)
  const [subs, setSubs] = useState<SubscriptionListRow[]>([])
  const [primaryCode, setPrimaryCode] = useState('QAR')
  const [histYears, setHistYears] = useState<{ year: string; total: number }[]>([])
  const [histMonths, setHistMonths] = useState<{ ym: string; total: number }[]>([])
  const [histPayments, setHistPayments] = useState<PaymentHistoryDetailRow[]>([])
  const [lastPayments, setLastPayments] = useState<
    Array<{ subscription_id: number; paid_at: string }>
  >([])
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryLimits, setCategoryLimits] = useState<Record<number, string>>({})
  const [priceChanges, setPriceChanges] = useState<PriceChangeRow[]>([])
  const { hydrate, refresh } = useFxManager()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const reload = useCallback(async () => {
    const [sum, rows, prim, payments, cats, limits, prices] = await Promise.all([
      statsSummary(),
      loadSubscriptionsForCashflow(),
      getPrimaryCurrencyCode(),
      loadLastPaymentDates(),
      loadCategories(),
      loadCategoryBudgetLimits(),
      loadPriceChanges()
    ])
    setSummary(sum)
    setSubs(rows)
    setPrimaryCode(prim)
    setLastPayments(payments)
    setCategories(cats)
    setCategoryLimits(limits)
    setPriceChanges(prices)
  }, [])

  /** Saves one category cap and reflects it immediately in the panel. */
  const saveCategoryLimit = useCallback(async (categoryId: number, raw: string) => {
    await setCategoryBudgetLimit(categoryId, raw)
    setCategoryLimits((current) => ({ ...current, [categoryId]: raw.trim() }))
  }, [])

  const reloadHistory = useCallback(async () => {
    const [y, m, details] = await Promise.all([
      loadPaymentHistoryByYear(),
      loadPaymentHistoryByMonth(),
      loadPaymentHistoryDetails()
    ])
    setHistYears(y)
    setHistMonths(m)
    setHistPayments(details)
  }, [])

  useEffect(() => {
    void hydrate()
    void reload()
  }, [hydrate, reload])

  useEffect(() => {
    if (tab !== 'history' && tab !== 'year') return
    void reloadHistory()
  }, [tab, reloadHistory])

  async function recalcFxSnapshots() {
    setBusy(true)
    setMsg(null)
    try {
      try {
        await refresh()
        setMsg(t('fx.updated'))
      } catch {
        setMsg(t('fx.offlineKeepBuiltin'))
      }
      const cacheRaw = await getSetting('fx_rates_cache')
      const ovrRaw = await getSetting('fx_overrides_json')
      const rates: UsdBasedRates = mergeRatesFromCacheJson(cacheRaw)
      let fxAt = new Date().toISOString()
      if (cacheRaw) {
        try {
          const p = JSON.parse(cacheRaw) as { fetchedAt?: string }
          if (p.fetchedAt) fxAt = p.fetchedAt
        } catch {
          /* ignore */
        }
      }
      let overrides: Record<string, number> | null = null
      if (ovrRaw) {
        try {
          overrides = JSON.parse(ovrRaw) as Record<string, number>
        } catch {
          overrides = null
        }
      }
      const prim = await getPrimaryCurrencyCode()
      const rows = await loadSubscriptionsForCashflow()
      const updates: Array<{ id: number; qar: number; fxFactor: number; fxAt: string }> = []
      for (const s of rows) {
        try {
          const { primary, fxFactor } = amountToPrimaryFromUsdBase(
            s.amount_original,
            s.currency_code,
            prim,
            rates,
            overrides
          )
          updates.push({ id: s.id, qar: primary, fxFactor, fxAt })
        } catch {
          /* skip */
        }
      }
      await batchUpdateSubscriptionQarSnapshots(updates)
      await reload()
    } finally {
      setBusy(false)
    }
  }

  return {
    summary,
    subs,
    lastPayments,
    priceChanges,
    categories,
    categoryLimits,
    saveCategoryLimit,
    primaryCode,
    histYears,
    histMonths,
    histPayments,
    busy,
    msg,
    reloadHistory,
    recalcFxSnapshots
  }
}

import type { TFunction } from 'i18next'
import type { SubscriptionFormValues } from '../../types'
import type { FxState } from '../../lib/fxState'
import { amountToPrimaryFromUsdBase } from '../../lib/fx'
import type { PrimaryPreview } from './types'

/** State transition applied when the user switches between free and paid modes. */
export function applyPayMode(
  prev: SubscriptionFormValues,
  mode: 'free' | 'paid',
  primary: string
): SubscriptionFormValues {
  if (mode === 'free') {
    return {
      ...prev,
      billing_model: 'free_account',
      amount_original: '0',
      currency_code: primary || prev.currency_code,
      interval_unit: '',
      auto_renew: false,
      next_due_date: '',
      end_date: '',
      wallet_method_id: '',
      credit_card_id: ''
    }
  }
  const nextBilling =
    prev.billing_model === 'one_time' || prev.billing_model === 'recurring'
      ? prev.billing_model
      : 'recurring'
  return {
    ...prev,
    billing_model: nextBilling,
    interval_unit: nextBilling === 'recurring' ? prev.interval_unit || 'month' : '',
    interval_count: prev.interval_count || '1',
    auto_renew: nextBilling === 'recurring',
    amount_original:
      prev.amount_original === '0' || prev.amount_original === '' ? '' : prev.amount_original,
    currency_code: prev.currency_code || primary
  }
}

/** Primary-currency preview of the typed amount, or the reason it cannot be shown. */
export function computePrimaryPreview(
  amountOriginal: string,
  cur: string,
  isPrimary: boolean,
  primary: string,
  usdRates: FxState['usdRates'],
  overrides: FxState['overrides'],
  t: TFunction
): PrimaryPreview {
  const amt = parseFloat(amountOriginal.replace(',', '.'))
  if (Number.isNaN(amt)) {
    return { primary: null, fxFactor: null, error: null }
  }
  if (isPrimary) {
    return { primary: amt, fxFactor: 1, error: null }
  }
  if (!cur) {
    return { primary: null, fxFactor: null, error: null }
  }
  try {
    const { primary: pr, fxFactor } = amountToPrimaryFromUsdBase(
      amt,
      cur,
      primary,
      usdRates,
      overrides
    )
    return { primary: pr, fxFactor, error: null }
  } catch {
    return { primary: null, fxFactor: null, error: t('fx.rateMissingHint') }
  }
}

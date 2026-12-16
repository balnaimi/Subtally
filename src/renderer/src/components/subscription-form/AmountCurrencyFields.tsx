import { useTranslation } from 'react-i18next'
import type { SubscriptionFormValues } from '../../types'
import type { CurrencyInfo } from '../../lib/currenciesData'
import type { FxState } from '../../lib/fxState'
import { tCurrency } from '../../lib/i18nLabels'
import { formatNumber, type FormatLocale } from '../../lib/format'
import type { PrimaryPreview, SetField } from './types'

export function AmountCurrencyFields({
  v,
  setField,
  currencyOptions
}: {
  v: SubscriptionFormValues
  setField: SetField
  currencyOptions: CurrencyInfo[]
}) {
  const { t } = useTranslation()
  return (
    <div className="grid-2 gap-s20">
      <div>
        <label className="label" htmlFor="field-amount">
          {t('form.amount')}
        </label>
        <input
          id="field-amount"
          className="input"
          value={v.amount_original}
          onChange={(e) => setField('amount_original', e.target.value)}
          inputMode="decimal"
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="field-currency">
          {t('form.currency')}
        </label>
        <select
          id="field-currency"
          className="select"
          required
          value={v.currency_code}
          onChange={(e) => setField('currency_code', e.target.value.toUpperCase())}
        >
          <option value="">{t('form.selectCurrency')}</option>
          {currencyOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} — {tCurrency(t, c.code)}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

export function FxPrimaryCard({
  primary,
  primaryMetaLabel,
  primaryPreview,
  locale,
  fx,
  onFetchFx
}: {
  primary: string
  primaryMetaLabel: string
  primaryPreview: PrimaryPreview
  locale: FormatLocale
  fx: FxState
  onFetchFx: () => Promise<void>
}) {
  const { t } = useTranslation()
  return (
    <div className="card stack-s12">
      <p className="fs-14 fw-500 muted">
        {t('form.approxPrimary', { code: primary, label: primaryMetaLabel })}
      </p>
      <p className="fs-20 fw-600 tone-success">
        {primaryPreview.primary != null
          ? formatNumber(primaryPreview.primary, locale, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            })
          : '—'}
      </p>
      {!fx.hasLiveFxCache ? <p className="fs-12 muted">{t('fx.builtinHint')}</p> : null}
      {primaryPreview.error ? <p className="tone-danger fs-14">{primaryPreview.error}</p> : null}
      <button
        type="button"
        className="btn btn-secondary full w-auto"
        onClick={() => void onFetchFx()}
      >
        {t('form.recalcFx')}
      </button>
    </div>
  )
}

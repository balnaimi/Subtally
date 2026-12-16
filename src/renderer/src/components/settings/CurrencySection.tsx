import { useTranslation } from 'react-i18next'
import { PRIMARY_CURRENCY_KEY, setSetting } from '../../db/repo'
import { listCurrenciesSorted } from '../../lib/currenciesData'
import { tCurrency } from '../../lib/i18nLabels'

export type CurrencySectionProps = {
  primaryCurrency: string
  setPrimaryCurrency: (code: string) => void
}

export function CurrencySection({ primaryCurrency, setPrimaryCurrency }: CurrencySectionProps) {
  const { t } = useTranslation()

  async function savePrimary(code: string) {
    await setSetting(PRIMARY_CURRENCY_KEY, code.trim().toUpperCase())
    setPrimaryCurrency(code.trim().toUpperCase())
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('settings.primaryCurrencyTitle')}</h3>
      <p className="fs-14 leading-relaxed muted">{t('settings.primaryCurrencyHint')}</p>
      <select
        className="select"
        value={primaryCurrency}
        onChange={(e) => void savePrimary(e.target.value)}
      >
        {listCurrenciesSorted().map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} — {tCurrency(t, c.code)}
          </option>
        ))}
      </select>
    </section>
  )
}

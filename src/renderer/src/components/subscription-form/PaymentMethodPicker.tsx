import { useTranslation } from 'react-i18next'
import type { CreditCard, WalletMethod } from '../../types'
import { tCardBrand, tPaymentService } from '../../lib/i18nLabels'
import { creditCardPrimaryLine } from '../../lib/creditCardDisplay'

export function PaymentMethodPicker({
  wallets,
  cards,
  value,
  onChange
}: {
  wallets: WalletMethod[]
  cards: CreditCard[]
  value: string
  onChange: (raw: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="label" htmlFor="field-paymentmethod">
        {t('form.paymentMethod')}
      </label>
      <select
        id="field-paymentmethod"
        className="select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{t('common.none')}</option>
        <optgroup label={t('form.paymentOptgroupServices')}>
          {wallets.map((w) => (
            <option key={`w-${w.id}`} value={`w:${w.id}`}>
              {tPaymentService(t, w.service_code)} · {w.account_text.slice(0, 24)}
              {w.account_text.length > 24 ? '…' : ''}
            </option>
          ))}
        </optgroup>
        <optgroup label={t('form.paymentOptgroupCards')}>
          {cards.map((c) => (
            <option key={`c-${c.id}`} value={`c:${c.id}`}>
              {creditCardPrimaryLine(c, tCardBrand(t, c.brand))} (
              {t('payment.expiresShort', { m: c.exp_month, y: c.exp_year })})
            </option>
          ))}
        </optgroup>
      </select>
      <p className="mt-s4 fs-12 muted">{t('form.paymentMethodHint')}</p>
    </div>
  )
}

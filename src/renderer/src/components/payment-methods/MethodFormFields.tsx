import { useTranslation } from 'react-i18next'
import type { CreditCard } from '../../types'
import { creditCardPrimaryLine } from '../../lib/creditCardDisplay'
import { tCardBrand, tPaymentService } from '../../lib/i18nLabels'
import { CARD_BRANDS, PAYMENT_SERVICES } from '../../lib/paymentCatalog'
import { ExpiryFields } from './ExpiryFields'

/** Card brand + description fields, shared by the add and edit forms. */
export function CardFormFields({
  variant,
  brand,
  setBrand,
  description,
  setDescription,
  last4,
  setLast4,
  expM,
  setExpM,
  expY,
  setExpY
}: {
  variant: 'add' | 'edit'
  brand: string
  setBrand: (v: string) => void
  description: string
  setDescription: (v: string) => void
  last4: string
  setLast4: (v: string) => void
  expM: string
  setExpM: (v: string) => void
  expY: string
  setExpY: (v: string) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <div>
        <label className="label">{t('payment.cardBrand')}</label>
        <select className="select" value={brand} onChange={(e) => setBrand(e.target.value)}>
          {CARD_BRANDS.map((b) => (
            <option key={b.code} value={b.code}>
              {tCardBrand(t, b.code)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">{t('payment.cardDescription')}</label>
        <textarea
          className="textarea"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('payment.cardDescriptionPlaceholder')}
        />
        <p className="mt-s4 fs-12 muted">{t('payment.cardDescriptionHint')}</p>
      </div>
      <ExpiryFields
        variant={variant}
        last4={last4}
        setLast4={setLast4}
        expM={expM}
        setExpM={setExpM}
        expY={expY}
        setExpY={setExpY}
      />
    </>
  )
}

/** Service + account + optional saved-card fields, shared by add and edit. */
export function WalletFormFields({
  service,
  setService,
  account,
  setAccount,
  linkCard,
  setLinkCard,
  cards,
  linkLabelKey
}: {
  service: string
  setService: (v: string) => void
  account: string
  setAccount: (v: string) => void
  linkCard: string
  setLinkCard: (v: string) => void
  cards: CreditCard[]
  linkLabelKey: 'payment.optionalLinkCard' | 'payment.savedCardPickerLabel'
}) {
  const { t } = useTranslation()

  return (
    <>
      <div>
        <label className="label">{t('payment.serviceName')}</label>
        <select className="select" value={service} onChange={(e) => setService(e.target.value)}>
          {PAYMENT_SERVICES.map((s) => (
            <option key={s.code} value={s.code}>
              {tPaymentService(t, s.code)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">{t('payment.accountOnService')}</label>
        <input className="input" value={account} onChange={(e) => setAccount(e.target.value)} />
      </div>
      <div>
        <label className="label">{t(linkLabelKey)}</label>
        <select className="select" value={linkCard} onChange={(e) => setLinkCard(e.target.value)}>
          <option value="">{t('common.none')}</option>
          {cards.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {creditCardPrimaryLine(c, tCardBrand(t, c.brand))}
            </option>
          ))}
        </select>
        <p className="mt-s4 fs-12 muted">{t('payment.savedCardPickerHint')}</p>
      </div>
    </>
  )
}

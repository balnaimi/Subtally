import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { loadCreditCards, loadWalletMethods } from '../db/repo'
import type { CreditCard, WalletMethod } from '../types'
import { formatUiError } from '../lib/uiErrors'
import { CardSection } from './payment-methods/CardSection'
import { WalletSection } from './payment-methods/WalletSection'

export function PaymentMethodsPanel() {
  const { t } = useTranslation()
  const [cards, setCards] = useState<CreditCard[]>([])
  const [wallets, setWallets] = useState<WalletMethod[]>([])
  const [tab, setTab] = useState<'card' | 'wallet'>('wallet')

  const [loadError, setLoadError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    // A rejected load used to escape as an unhandled rejection and leave the
    // lists silently empty.
    try {
      const [c, w] = await Promise.all([loadCreditCards(), loadWalletMethods()])
      setLoadError(null)
      setCards(c)
      setWallets(w)
    } catch (e) {
      setLoadError(formatUiError(t, e))
    }
  }, [t])

  useEffect(() => {
    void reload()
  }, [reload])

  return (
    <div className="stack-s16">
      {loadError ? (
        <p className="alert" role="alert">
          {loadError}
        </p>
      ) : null}
      <div className="row row-wrap gap-s6">
        <button
          type="button"
          className={`chip ${tab === 'wallet' ? 'chip-active' : 'chip-idle'}`}
          onClick={() => setTab('wallet')}
        >
          {t('payment.walletTab')}
        </button>
        <button
          type="button"
          className={`chip ${tab === 'card' ? 'chip-active' : 'chip-idle'}`}
          onClick={() => setTab('card')}
        >
          {t('payment.cardTab')}
        </button>
      </div>

      {tab === 'wallet' ? (
        <WalletSection cards={cards} wallets={wallets} onChanged={reload} />
      ) : (
        <CardSection cards={cards} onChanged={reload} />
      )}
    </div>
  )
}

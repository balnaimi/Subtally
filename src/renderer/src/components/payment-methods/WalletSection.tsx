import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { insertWalletMethod } from '../../db/repo'
import type { CreditCard, WalletMethod } from '../../types'
import { WalletFormFields } from './MethodFormFields'
import { WalletRow } from './WalletRow'

export function WalletSection({
  cards,
  wallets,
  onChanged
}: {
  cards: CreditCard[]
  wallets: WalletMethod[]
  onChanged: () => void
}) {
  const { t } = useTranslation()
  const [service, setService] = useState('PAYPAL')
  const [account, setAccount] = useState('')
  const [linkCard, setLinkCard] = useState('')

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!account.trim()) return
    await insertWalletMethod({
      service_code: service,
      account_text: account.trim(),
      linked_card_id: linkCard ? parseInt(linkCard, 10) : null
    })
    setAccount('')
    setLinkCard('')
    onChanged()
  }

  return (
    <div className="stack-s16">
      <form onSubmit={add} className="panel stack-s12 p-s12">
        <h3 className="fw-600">{t('payment.addWallet')}</h3>
        <WalletFormFields
          service={service}
          setService={setService}
          account={account}
          setAccount={setAccount}
          linkCard={linkCard}
          setLinkCard={setLinkCard}
          cards={cards}
          linkLabelKey="payment.optionalLinkCard"
        />
        <button type="submit" className="btn btn-primary">
          {t('payment.saveWallet')}
        </button>
      </form>

      <ul className="panel divide-y overflow-hidden">
        {wallets.length === 0 ? (
          <li className="px-s16 py-s12 fs-14 muted">{t('payment.noWallets')}</li>
        ) : (
          wallets.map((w) => <WalletRow key={w.id} w={w} cards={cards} onChanged={onChanged} />)
        )}
      </ul>
    </div>
  )
}

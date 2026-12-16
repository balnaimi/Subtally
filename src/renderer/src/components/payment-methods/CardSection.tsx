import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { insertCreditCard } from '../../db/repo'
import type { CreditCard } from '../../types'
import { CardFormFields } from './MethodFormFields'
import { CardRow } from './CardRow'

export function CardSection({ cards, onChanged }: { cards: CreditCard[]; onChanged: () => void }) {
  const { t } = useTranslation()
  const [brand, setBrand] = useState('VISA')
  const [last4, setLast4] = useState('')
  const [description, setDescription] = useState('')
  const [expM, setExpM] = useState(String(new Date().getMonth() + 1))
  const [expY, setExpY] = useState(String(new Date().getFullYear()))

  async function add(e: React.FormEvent) {
    e.preventDefault()
    const d = last4.replace(/\D/g, '').slice(0, 4)
    if (d.length !== 4) return
    const m = parseInt(expM, 10)
    const y = parseInt(expY, 10)
    if (m < 1 || m > 12 || y < 2000) return
    await insertCreditCard({
      brand,
      last4: d,
      exp_month: m,
      exp_year: y,
      description: description.trim() || null
    })
    setLast4('')
    setDescription('')
    onChanged()
  }

  return (
    <div className="stack-s16">
      <form onSubmit={add} className="panel stack-s12 p-s12">
        <h3 className="fw-600">{t('payment.addCard')}</h3>
        <CardFormFields
          variant="add"
          brand={brand}
          setBrand={setBrand}
          description={description}
          setDescription={setDescription}
          last4={last4}
          setLast4={setLast4}
          expM={expM}
          setExpM={setExpM}
          expY={expY}
          setExpY={setExpY}
        />
        <button type="submit" className="btn btn-primary">
          {t('payment.saveCard')}
        </button>
      </form>

      <ul className="panel divide-y overflow-hidden">
        {cards.length === 0 ? (
          <li className="px-s16 py-s12 fs-14 muted">{t('payment.noCards')}</li>
        ) : (
          cards.map((c) => <CardRow key={c.id} c={c} onChanged={onChanged} />)
        )}
      </ul>
    </div>
  )
}

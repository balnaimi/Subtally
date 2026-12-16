import { useTranslation } from 'react-i18next'

/**
 * The last4 + expiry grid. Add and edit differ only in the input attributes the
 * original markup used, so `variant` keeps both renders byte-identical.
 */
export function ExpiryFields({
  variant,
  last4,
  setLast4,
  expM,
  setExpM,
  expY,
  setExpY
}: {
  variant: 'add' | 'edit'
  last4: string
  setLast4: (v: string) => void
  expM: string
  setExpM: (v: string) => void
  expY: string
  setExpY: (v: string) => void
}) {
  const { t } = useTranslation()
  const edit = variant === 'edit'

  return (
    <div className="grid-1 gap-s16 grid-cols-3">
      <div>
        <label className="label">{t('payment.cardLast4')}</label>
        <input
          className="input mono"
          value={last4}
          maxLength={4}
          onChange={(e) =>
            edit
              ? setLast4(e.target.value)
              : setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))
          }
        />
      </div>
      <div>
        <label className="label">{t('payment.cardExpMonth')}</label>
        {edit ? (
          <input
            type="number"
            className="input full min-0"
            value={expM}
            onChange={(e) => setExpM(e.target.value)}
          />
        ) : (
          <input
            type="number"
            min={1}
            max={12}
            className="input"
            value={expM}
            onChange={(e) => setExpM(e.target.value)}
          />
        )}
      </div>
      <div>
        <label className="label">{t('payment.cardExpYear')}</label>
        {edit ? (
          <input
            type="number"
            className="input full min-0"
            value={expY}
            onChange={(e) => setExpY(e.target.value)}
          />
        ) : (
          <input
            type="number"
            min={2020}
            max={2100}
            className="input"
            value={expY}
            onChange={(e) => setExpY(e.target.value)}
          />
        )}
      </div>
    </div>
  )
}

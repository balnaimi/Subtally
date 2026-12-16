import { useTranslation } from 'react-i18next'
import type { SetField } from './types'
import type { SubscriptionFormValues } from '../../types'

export function RecoveryFields({ v, setField }: { v: SubscriptionFormValues; setField: SetField }) {
  const { t } = useTranslation()
  return (
    <div className="stack-s8 bordered-t bordered pt-s12">
      <label className="label">{t('form.recoveryContact')}</label>
      <p className="fs-12 muted">{t('form.recoveryContactHint')}</p>
      <div className="row row-wrap gap-s8">
        <button
          type="button"
          className={v.recovery_contact_kind === 'email' ? 'choice-active' : 'choice-idle'}
          onClick={() => setField('recovery_contact_kind', 'email')}
        >
          {t('form.recoveryEmail')}
        </button>
        <button
          type="button"
          className={v.recovery_contact_kind === 'phone' ? 'choice-active' : 'choice-idle'}
          onClick={() => setField('recovery_contact_kind', 'phone')}
        >
          {t('form.recoveryPhone')}
        </button>
        {v.recovery_contact_kind ? (
          <button
            type="button"
            className="choice-idle fs-12"
            onClick={() => {
              setField('recovery_contact_kind', '')
              setField('recovery_contact', '')
            }}
          >
            {t('common.none')}
          </button>
        ) : null}
      </div>
      {v.recovery_contact_kind ? (
        <input
          className="input"
          dir="ltr"
          type={v.recovery_contact_kind === 'phone' ? 'tel' : 'text'}
          value={v.recovery_contact}
          onChange={(e) => setField('recovery_contact', e.target.value)}
          placeholder={
            v.recovery_contact_kind === 'phone'
              ? t('form.recoveryPhonePlaceholder')
              : t('form.recoveryEmailPlaceholder')
          }
          autoComplete="off"
        />
      ) : null}
    </div>
  )
}

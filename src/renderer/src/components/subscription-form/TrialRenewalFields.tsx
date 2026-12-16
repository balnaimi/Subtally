import { useTranslation } from 'react-i18next'
import type { SubscriptionFormValues } from '../../types'
import type { SetField } from './types'

export function TrialRenewalFields({
  v,
  setField
}: {
  v: SubscriptionFormValues
  setField: SetField
}) {
  const { t } = useTranslation()
  return (
    <div className="grid-2 gap-s20">
      <div>
        <label className="label" htmlFor="field-trialendson">
          {t('form.trialEndsOn')}
        </label>
        <input
          id="field-trialendson"
          type="date"
          className="input"
          value={v.trial_ends_on}
          onChange={(e) => setField('trial_ends_on', e.target.value)}
        />
        <p className="mt-s4 fs-12 muted">{t('form.trialEndsOnHint')}</p>
      </div>
      <div className="row row-end pb-s4">
        <label className="row cursor-pointer gap-s10 fs-14">
          <input
            type="checkbox"
            className="sq-s16 r-xs bordered tone-success"
            checked={v.renewal_cancelled}
            onChange={(e) => setField('renewal_cancelled', e.target.checked)}
          />
          {t('form.renewalCancelled')}
        </label>
      </div>
    </div>
  )
}

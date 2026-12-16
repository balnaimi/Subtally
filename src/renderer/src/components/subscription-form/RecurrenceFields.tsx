import { useTranslation } from 'react-i18next'
import type { SubscriptionFormValues } from '../../types'
import type { SetField } from './types'

export function RecurrenceFields({
  v,
  setField
}: {
  v: SubscriptionFormValues
  setField: SetField
}) {
  const { t } = useTranslation()
  return (
    <div className="stack-s20 bordered-t bordered pt-s20">
      <div>
        <label className="label" htmlFor="field-interval">
          {t('form.interval')}
        </label>
        <div className="mt-s8 row gap-s12 row-wrap row-end">
          <select
            id="field-interval"
            className="select min-w-s128 grow"
            value={v.interval_unit}
            onChange={(e) =>
              setField('interval_unit', e.target.value as SubscriptionFormValues['interval_unit'])
            }
          >
            <option value="">—</option>
            <option value="day">{t('interval.day')}</option>
            <option value="week">{t('interval.week')}</option>
            <option value="month">{t('interval.month')}</option>
            <option value="year">{t('interval.year')}</option>
          </select>
          <div className="min-0 grow">
            <label className="label" htmlFor="field-intervalcount">
              {t('form.intervalCount')}
            </label>
            <input
              id="field-intervalcount"
              type="number"
              min={1}
              className="input max-w-xs"
              value={v.interval_count}
              onChange={(e) => setField('interval_count', e.target.value)}
            />
            {v.interval_unit === 'year' ? (
              <p className="mt-s4 fs-12 leading-relaxed muted">{t('form.intervalCountHintYear')}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

export function AutoRenewToggle({
  autoRenew,
  onChange
}: {
  autoRenew: boolean
  onChange: (checked: boolean) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="row row-wrap gap-s12">
      <label className="row cursor-pointer gap-s10 fs-14">
        <input
          type="checkbox"
          className="sq-s16 r-xs bordered tone-success"
          checked={autoRenew}
          onChange={(e) => onChange(e.target.checked)}
        />
        {t('form.autoRenew')}
      </label>
    </div>
  )
}

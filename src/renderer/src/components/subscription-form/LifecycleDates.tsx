import { useTranslation } from 'react-i18next'
import type { SubscriptionFormValues } from '../../types'
import type { SetField } from './types'

export function LifecycleDates({ v, setField }: { v: SubscriptionFormValues; setField: SetField }) {
  const { t } = useTranslation()
  return (
    <div className="grid-2 gap-s20">
      <div>
        <label className="label" htmlFor="field-paiddate">
          {v.billing_model === 'one_time' ? t('form.paidDate') : t('form.startDate')}
        </label>
        <input
          id="field-paiddate"
          type="date"
          className="input"
          value={v.start_date}
          onChange={(e) => setField('start_date', e.target.value)}
        />
      </div>
      {v.billing_model === 'one_time' ? (
        <div>
          <label className="label" htmlFor="field-nextdueoptional">
            {t('form.nextDueOptional')}
          </label>
          <input
            id="field-nextdueoptional"
            type="date"
            className="input"
            value={v.next_due_date}
            onChange={(e) => setField('next_due_date', e.target.value)}
          />
        </div>
      ) : null}
      <div className="col-span-2">
        <label className="label" htmlFor="field-enddate">
          {t('form.endDate')}
        </label>
        <input
          id="field-enddate"
          type="date"
          className="input"
          value={v.end_date}
          onChange={(e) => setField('end_date', e.target.value)}
        />
      </div>
    </div>
  )
}

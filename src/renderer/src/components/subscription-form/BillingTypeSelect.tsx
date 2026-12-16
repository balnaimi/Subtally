import { useTranslation } from 'react-i18next'
import type { BillingModel } from '../../types'

export function BillingTypeSelect({
  value,
  onChange
}: {
  value: BillingModel
  onChange: (next: 'recurring' | 'one_time') => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="label" htmlFor="form-billing-type">
        {t('form.billingType')}
      </label>
      <select
        id="form-billing-type"
        className="select"
        value={value}
        onChange={(e) => {
          const next = e.target.value as 'recurring' | 'one_time'
          onChange(next)
        }}
      >
        <option value="recurring">{t('billing.recurring')}</option>
        <option value="one_time">{t('billing.one_time')}</option>
      </select>
    </div>
  )
}

export function PaidBlockedBanner() {
  const { t } = useTranslation()
  return (
    <div className="banner-warn fs-14">
      <p className="fw-600">{t('form.needsPaymentMethodTitle')}</p>
      <p className="muted mt-s4 leading-relaxed">{t('form.needsPaymentMethodBody')}</p>
    </div>
  )
}

export function TitleField({
  title,
  onChange
}: {
  title: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="label" htmlFor="field-freetitle">
        {t('form.freeTitle')}
      </label>
      <input
        id="field-freetitle"
        className="input"
        value={title}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    </div>
  )
}

export function NotesField({
  notes,
  onChange
}: {
  notes: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="label" htmlFor="field-notes">
        {t('form.notes')}
      </label>
      <textarea
        id="field-notes"
        className="textarea"
        value={notes}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('form.notesPlaceholder')}
      />
      <p className="mt-s6 fs-12 muted">{t('form.notesHint')}</p>
    </div>
  )
}

export function FreeCreatedAtField({
  startDate,
  onChange
}: {
  startDate: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="label" htmlFor="field-freecreatedat">
        {t('form.freeCreatedAt')}
      </label>
      <input
        id="field-freecreatedat"
        type="date"
        className="input"
        value={startDate}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="mt-s6 fs-12 muted">{t('form.freeCreatedAtHint')}</p>
    </div>
  )
}

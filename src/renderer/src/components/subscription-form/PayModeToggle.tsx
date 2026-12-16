import { useTranslation } from 'react-i18next'

export function PayModeToggle({
  isFree,
  onApplyMode
}: {
  isFree: boolean
  onApplyMode: (mode: 'free' | 'paid') => void
}) {
  const { t } = useTranslation()
  return (
    <div className="stack-s12">
      <label className="label">{t('form.accountPayMode')}</label>
      <div className="row row-wrap gap-s8">
        <button
          type="button"
          className={isFree ? 'choice-active' : 'choice-idle'}
          onClick={() => onApplyMode('free')}
        >
          {t('form.accountPayFree')}
        </button>
        <button
          type="button"
          className={!isFree ? 'choice-active' : 'choice-idle'}
          onClick={() => onApplyMode('paid')}
        >
          {t('form.accountPayPaid')}
        </button>
      </div>
      <p className="fs-12 muted">
        {isFree ? t('form.accountPayFreeHint') : t('form.accountPayPaidHint')}
      </p>
    </div>
  )
}

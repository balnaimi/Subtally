import { useTranslation } from 'react-i18next'
import { MONTHLY_BUDGET_LIMIT_KEY, setSetting } from '../../db/repo'

export type BudgetSectionProps = {
  monthlyBudget: string
  setMonthlyBudget: (value: string) => void
}

export function BudgetSection({ monthlyBudget, setMonthlyBudget }: BudgetSectionProps) {
  const { t } = useTranslation()

  async function saveMonthlyBudget() {
    const trimmed = monthlyBudget.trim()
    await setSetting(MONTHLY_BUDGET_LIMIT_KEY, trimmed)
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('settings.budgetTitle')}</h3>
      <p className="fs-14 leading-relaxed muted">{t('settings.budgetHint')}</p>
      <div className="row gap-s12 row-end">
        <div className="min-0 grow">
          <label className="label" htmlFor="monthly-budget">
            {t('settings.budgetLabel')}
          </label>
          <input
            id="monthly-budget"
            className="input mt-s4"
            inputMode="decimal"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value)}
            placeholder={t('settings.budgetPlaceholder')}
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void saveMonthlyBudget()}
        >
          {t('common.save')}
        </button>
      </div>
    </section>
  )
}

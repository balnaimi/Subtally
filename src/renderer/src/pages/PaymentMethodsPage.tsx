import { useTranslation } from 'react-i18next'
import { PaymentMethodsPanel } from '../components/PaymentMethodsPanel'

export function PaymentMethodsPage() {
  const { t } = useTranslation()

  return (
    <div className="stack">
      <header>
        <h1 className="page-title">{t('payment.pageTitle')}</h1>
        <p className="page-subtitle">{t('payment.pageSubtitle')}</p>
      </header>
      <PaymentMethodsPanel />
    </div>
  )
}

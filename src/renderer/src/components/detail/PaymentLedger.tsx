import { useTranslation } from 'react-i18next'
import type { IntervalUnit, PaymentEvent } from '../../types'
import type { SubscriptionListRow } from '../../db/repo'
import { PAYMENT_NOTE_MARK_PAID } from '../../db/repo'
import { formatDate, formatMoney, type FormatLocale } from '../../lib/format'
import { effectiveRenewalSteps } from '../../lib/paymentRenewal'
import { DualCurrencyAmounts } from '../DualCurrencyAmounts'
import { renewalStepUnitWord } from './renewalStepUnit'

export function PaymentLedger({
  sub,
  payments,
  locale,
  primaryCode
}: {
  sub: SubscriptionListRow
  payments: PaymentEvent[]
  locale: FormatLocale
  primaryCode: string
}) {
  const { t } = useTranslation()
  return (
    <div>
      <h3 className="mb-s12 fw-600">{t('detail.payments')}</h3>
      <ul className="stack-s12">
        {payments.length === 0 ? (
          <>
            <li className="muted">{t('common.none')}</li>
            <li className="list-plain r-md bordered bg-surface-2 px-s12 py-s10 fs-12 leading-relaxed">
              {t('detail.paymentsLedgerEmptyExplain')}
            </li>
          </>
        ) : (
          payments.map((p) => (
            <li key={p.id} className="card py-s12 fs-14">
              <span className="fw-600">{formatDate(p.paid_at, locale)}</span>
              {p.amount_original != null ? (
                <div className="mt-s8">
                  <DualCurrencyAmounts
                    size="sm"
                    originalAmount={p.amount_original}
                    originalCode={p.currency ?? sub.currency_code}
                    approxAmount={p.amount_qar}
                    approxCode={primaryCode}
                  />
                </div>
              ) : p.amount_qar != null ? (
                <span dir="ltr" className="mt-s8 inline-flex gap-s4 tabular fw-500 tone-success">
                  ≈ {formatMoney(p.amount_qar, primaryCode, locale)}
                </span>
              ) : null}
              {(() => {
                const steps = effectiveRenewalSteps(p)
                const iu = sub.interval_unit as IntervalUnit | null
                return steps != null ? (
                  <span className="me-s8 mt-s4 block fs-12 tone-warning">
                    {iu
                      ? t('detail.renewalStepsLine', {
                          count: steps,
                          unit: renewalStepUnitWord(t, iu, steps)
                        })
                      : t('detail.renewalStepsLineNoUnit', { count: steps })}
                  </span>
                ) : null
              })()}
              {p.note ? (
                <p className="mt-s8 fs-12 muted">
                  {p.note === PAYMENT_NOTE_MARK_PAID ? t('detail.paymentNoteMarkPaid') : p.note}
                </p>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

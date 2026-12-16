import { useTranslation } from 'react-i18next'
import type { SubscriptionListRow } from '../../db/repo'

export function PaymentsPanel({
  sub,
  open,
  onToggleOpen,
  payDate,
  setPayDate,
  payAmount,
  setPayAmount,
  payNote,
  setPayNote,
  payBusy,
  payMsg,
  advanceRecurring,
  setAdvanceRecurring,
  payRenewalSteps,
  setPayRenewalSteps,
  onRecordPayment,
  backfillFrom,
  setBackfillFrom,
  backfillUntil,
  setBackfillUntil,
  backfillBusy,
  backfillMsg,
  backfillAdvanceNext,
  setBackfillAdvanceNext,
  onBackfillPayments
}: {
  sub: SubscriptionListRow
  open: boolean
  onToggleOpen: () => void
  payDate: string
  setPayDate: (value: string) => void
  payAmount: string
  setPayAmount: (value: string) => void
  payNote: string
  setPayNote: (value: string) => void
  payBusy: boolean
  payMsg: string | null
  advanceRecurring: boolean
  setAdvanceRecurring: (value: boolean) => void
  payRenewalSteps: string
  setPayRenewalSteps: (value: string) => void
  onRecordPayment: () => void
  backfillFrom: string
  setBackfillFrom: (value: string) => void
  backfillUntil: string
  setBackfillUntil: (value: string) => void
  backfillBusy: boolean
  backfillMsg: string | null
  backfillAdvanceNext: boolean
  setBackfillAdvanceNext: (value: boolean) => void
  onBackfillPayments: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="card stack-s16">
      <div className="row gap-s12 row-between">
        <div>
          <h3 className="fw-600">{t('detail.paymentsSection')}</h3>
          <p className="mt-s4 fs-12 muted">{t('detail.paymentsSectionHint')}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary grow-0 px-s16"
          disabled={Boolean(sub.cancelled_at)}
          title={sub.cancelled_at ? t('detail.paymentsDisabledCancelled') : undefined}
          onClick={onToggleOpen}
        >
          {open ? t('detail.closePaymentPanel') : t('detail.openPaymentPanel')}
        </button>
      </div>
      {sub.cancelled_at ? (
        <p className="fs-12 muted">{t('detail.paymentsReadOnlyCancelled')}</p>
      ) : null}

      {open ? (
        <div className="stack-s24 bordered-t bordered pt-s16">
          <div className="stack-s16">
            <h4 className="fs-14 fw-600">{t('detail.addPayment')}</h4>
            <div>
              <label className="label" htmlFor="field-paidat">
                {t('detail.paidAt')}
              </label>
              <input
                id="field-paidat"
                type="date"
                className="input"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="field-amount">
                {t('list.amount')}
              </label>
              <input
                id="field-amount"
                className="input"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="field-paymentnote">
                {t('detail.paymentNote')}
              </label>
              <input
                id="field-paymentnote"
                className="input"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
              />
            </div>
            {sub.billing_model === 'recurring' && sub.interval_unit ? (
              <div>
                <label className="label" htmlFor="field-renewalstepsthispayment">
                  {t('detail.renewalStepsThisPayment')}
                </label>
                <input
                  id="field-renewalstepsthispayment"
                  type="number"
                  min={1}
                  className="input max-w-xs"
                  value={payRenewalSteps}
                  onChange={(e) => setPayRenewalSteps(e.target.value)}
                />
                <p className="mt-s4 fs-12 leading-relaxed muted">{t('detail.renewalStepsHint')}</p>
              </div>
            ) : null}
            {sub.billing_model === 'recurring' ? (
              <div className="stack-s8">
                <label className="row cursor-pointer gap-s10 fs-14">
                  <input
                    type="checkbox"
                    className="sq-s16 r-xs bordered tone-success"
                    checked={advanceRecurring}
                    onChange={(e) => setAdvanceRecurring(e.target.checked)}
                  />
                  <span>{t('detail.advanceRecurring')}</span>
                </label>
                <p className="fs-12 leading-relaxed muted">{t('detail.advanceRecurringHint')}</p>
              </div>
            ) : null}
            <button
              type="button"
              className="btn btn-primary full w-auto"
              disabled={payBusy}
              onClick={() => void onRecordPayment()}
            >
              {t('detail.recordPayment')}
            </button>
            {payMsg ? (
              <p className="alert" role="alert">
                {payMsg}
              </p>
            ) : null}
          </div>

          {sub.billing_model === 'recurring' && sub.interval_unit ? (
            <div className="stack-s16 bordered-t bordered-dashed bordered pt-s24">
              <h4 className="fs-14 fw-600">{t('detail.backfillTitle')}</h4>
              <p className="fs-12 leading-relaxed muted">{t('detail.backfillExplain')}</p>
              <div className="grid-2 gap-s16">
                <div>
                  <label className="label" htmlFor="field-backfillfrom">
                    {t('detail.backfillFrom')}
                  </label>
                  <input
                    id="field-backfillfrom"
                    type="date"
                    className="input"
                    value={backfillFrom}
                    onChange={(e) => setBackfillFrom(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="field-backfilluntil">
                    {t('detail.backfillUntil')}
                  </label>
                  <input
                    id="field-backfilluntil"
                    type="date"
                    className="input"
                    value={backfillUntil}
                    onChange={(e) => setBackfillUntil(e.target.value)}
                  />
                </div>
              </div>
              <label className="row cursor-pointer gap-s10 fs-14">
                <input
                  type="checkbox"
                  className="sq-s16 r-xs bordered tone-success"
                  checked={backfillAdvanceNext}
                  onChange={(e) => setBackfillAdvanceNext(e.target.checked)}
                />
                <span>{t('detail.backfillAdvanceNext')}</span>
              </label>
              <button
                type="button"
                className="btn btn-secondary full w-auto"
                disabled={backfillBusy}
                onClick={() => void onBackfillPayments()}
              >
                {t('detail.backfillGenerate')}
              </button>
              {backfillMsg ? <p className="fs-14">{backfillMsg}</p> : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

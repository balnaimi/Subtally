import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { formatUiError } from '../lib/uiErrors'
import { toFormatLocale } from '../lib/format'
import {
  cancelSubscription,
  confirmSubscriptionPaid,
  stopSubscriptionKeepAccount,
  reactivateSubscription,
  pauseSubscription,
  resumeSubscription,
  recordPayment,
  recordPaymentsBatch,
  subscriptionNeedsPaidAttention,
  type SubscriptionListRow
} from '../db/repo'
import type { PaymentEvent, SubscriptionAuditEntry } from '../types'
import { formatDateInput } from '../lib/schedule'
import { formatDate as formatDateValue } from '../lib/format'
import { DueProgressBar } from '../components/DueProgressBar'
import { AccountMergePanel } from '../components/AccountMergePanel'
import { deleteAccountUndoably } from '../lib/undoActions'
import { accountPaymentStatus, isFreeAccount, isPaidSubscription } from '../lib/subscriptionKind'
import { DetailHeader } from '../components/detail/DetailHeader'
import { LifecycleActions, LifecycleConfirmDialogs } from '../components/detail/LifecycleActions'
import { PaymentsPanel } from '../components/detail/PaymentsPanel'
import { PaymentLedger } from '../components/detail/PaymentLedger'
import { AuditLogPanel } from '../components/detail/AuditLogPanel'
import { primaryFromEntered } from '../components/detail/primaryFromEntered'
import { computePaymentNextDueDate } from '../components/detail/recordPayment'
import { buildBackfillPlan } from '../components/detail/backfill'
import { useCopyField } from '../components/detail/useCopyField'
import { progressSubFor } from '../components/detail/progressSub'
import { loadDetailData } from '../components/detail/loadDetail'
import { notifyMarkPaidError } from '../components/detail/markPaidNotification'
import { AttachmentsPanel } from '../components/detail/AttachmentsPanel'

export function DetailPage() {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const { id } = useParams<{ id: string }>()
  const nav = useNavigate()
  const [loading, setLoading] = useState(true)
  const [sub, setSub] = useState<SubscriptionListRow | null>(null)
  const [payments, setPayments] = useState<PaymentEvent[]>([])
  const [auditLog, setAuditLog] = useState<SubscriptionAuditEntry[]>([])
  const [primaryCode, setPrimaryCode] = useState('QAR')

  const [payDate, setPayDate] = useState(() => formatDateInput(new Date()))
  const [payAmount, setPayAmount] = useState('')
  const [payNote, setPayNote] = useState('')
  const [payBusy, setPayBusy] = useState(false)
  const [payMsg, setPayMsg] = useState<string | null>(null)
  const [advanceRecurring, setAdvanceRecurring] = useState(true)
  const [payRenewalSteps, setPayRenewalSteps] = useState('1')
  const { copiedKey, copyField } = useCopyField()
  const [paymentsOpen, setPaymentsOpen] = useState(false)
  const [backfillFrom, setBackfillFrom] = useState('')
  const [backfillUntil, setBackfillUntil] = useState(() => formatDateInput(new Date()))
  const [backfillBusy, setBackfillBusy] = useState(false)
  const [backfillMsg, setBackfillMsg] = useState<string | null>(null)
  const [backfillAdvanceNext, setBackfillAdvanceNext] = useState(true)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false)
  const [stopPayConfirmOpen, setStopPayConfirmOpen] = useState(false)

  const reload = useCallback(async () => {
    if (!id) return
    setLoading(true)
    const sid = parseInt(id, 10)
    try {
      const [s, p, prim, audit] = await loadDetailData(sid)
      setSub(s)
      setPayments(p)
      setPrimaryCode(prim)
      setAuditLog(audit)
      if (s) {
        setPayAmount(String(s.amount_original))
        setBackfillFrom(s.start_date?.slice(0, 10) ?? '')
        if (s.billing_model === 'recurring') {
          setPayRenewalSteps(String(Math.max(1, s.interval_count ?? 1)))
        }
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void reload()
  }, [reload])

  const paidDateKeys = useMemo(
    () => new Set(payments.map((p) => p.paid_at.slice(0, 10))),
    [payments]
  )

  async function handleDelete() {
    if (!id || !sub) return
    // Deletion is offered back through the undo toast, so the confirmation only
    // has to catch a mis-click, not an irreversible loss.
    await deleteAccountUndoably(parseInt(id, 10), sub.title)
    setDeleteConfirmOpen(false)
    nav('/')
  }

  async function handlePauseToggle() {
    if (!id || !sub) return
    const sid = parseInt(id, 10)
    if (sub.paused_at) await resumeSubscription(sid)
    else await pauseSubscription(sid)
    await reload()
  }

  async function handleRecordPayment() {
    if (!id || !sub || payBusy) return
    const sid = parseInt(id, 10)
    const paidAt = payDate
    const amt = parseFloat(payAmount.replace(',', '.'))

    if (!Number.isFinite(amt) || amt < 0) {
      setPayMsg(t('detail.payAmountInvalid'))
      return
    }
    if (!paidAt) {
      setPayMsg(t('detail.payDateInvalid'))
      return
    }

    setPayMsg(null)
    setPayBusy(true)
    try {
      const amortisedPrimary = primaryFromEntered(sub, amt)
      const parsedSteps = parseInt(payRenewalSteps.trim(), 10)
      const renewalStepsForPayment =
        sub.billing_model === 'recurring' && Number.isFinite(parsedSteps) && parsedSteps > 0
          ? parsedSteps
          : null

      const nextDueDate = computePaymentNextDueDate(
        sub,
        paidAt,
        advanceRecurring,
        renewalStepsForPayment
      )

      // One transaction: the payment and the advanced due date can no longer
      // drift apart if the second write fails.
      await recordPayment({
        subId: sid,
        paidAt,
        amountOriginal: amt,
        currency: sub.currency_code,
        amountQar: amortisedPrimary,
        renewalStepCount: renewalStepsForPayment,
        note: payNote.trim() || null,
        nextDueDate
      })
      setPayNote('')
      await reload()
    } catch (e) {
      setPayMsg(formatUiError(t, e))
    } finally {
      setPayBusy(false)
    }
  }

  async function handleBackfillPayments() {
    if (!id || !sub) return
    setBackfillMsg(null)
    const sid = parseInt(id, 10)
    const plan = buildBackfillPlan(
      sub,
      sid,
      backfillFrom,
      backfillUntil,
      paidDateKeys,
      backfillAdvanceNext,
      t
    )
    if (!plan.ok) {
      setBackfillMsg(plan.message)
      return
    }

    setBackfillBusy(true)
    try {
      // Payments and the advanced due date commit together.
      await recordPaymentsBatch({
        subId: sid,
        events: plan.events,
        nextDueDate: plan.nextDueDate
      })
      setBackfillMsg(t('detail.backfillDone', { count: plan.count }))
      void reload()
    } catch (e) {
      setBackfillMsg(formatUiError(t, e))
    } finally {
      setBackfillBusy(false)
    }
  }

  async function handleMarkPaid() {
    if (!id) return
    try {
      await confirmSubscriptionPaid(parseInt(id, 10))
      void reload()
    } catch (err) {
      await notifyMarkPaidError(t, err)
    }
  }

  async function handleReactivate() {
    if (!id) return
    await reactivateSubscription(parseInt(id, 10))
    void reload()
  }

  async function handleMarkCancelled() {
    if (!id) return
    await cancelSubscription(parseInt(id, 10))
    setCancelConfirmOpen(false)
    void reload()
  }

  async function handleStopSubscriptionKeepAccount() {
    if (!id) return
    await stopSubscriptionKeepAccount(parseInt(id, 10))
    setStopPayConfirmOpen(false)
    void reload()
  }

  if (loading) {
    return <p className="muted">{t('common.loading')}</p>
  }
  if (!sub) {
    return <p className="muted">{t('common.error')}</p>
  }

  const progSub = progressSubFor(sub)

  const needsPaid = subscriptionNeedsPaidAttention(sub)
  const free = isFreeAccount(sub)
  const paid = isPaidSubscription(sub)
  const payStatus = accountPaymentStatus(sub)

  return (
    <>
      <LifecycleConfirmDialogs
        cancelAccountOpen={cancelConfirmOpen}
        stopPaymentOpen={stopPayConfirmOpen}
        deleteOpen={deleteConfirmOpen}
        onCancelAccount={handleMarkCancelled}
        onStopPayment={handleStopSubscriptionKeepAccount}
        onDelete={handleDelete}
        onDismissCancelAccount={() => setCancelConfirmOpen(false)}
        onDismissStopPayment={() => setStopPayConfirmOpen(false)}
        onDismissDelete={() => setDeleteConfirmOpen(false)}
      />
      <div className="stack stack-s16">
        <DetailHeader
          sub={sub}
          locale={locale}
          free={free}
          needsPaid={needsPaid}
          payStatus={payStatus}
          primaryCode={primaryCode}
          copiedKey={copiedKey}
          onCopy={copyField}
          onMarkPaid={handleMarkPaid}
          onChanged={() => void reload()}
          actions={
            <LifecycleActions
              subId={sub.id}
              cancelled={Boolean(sub.cancelled_at)}
              paused={Boolean(sub.paused_at)}
              onPause={() => void handlePauseToggle()}
              onResume={() => void handlePauseToggle()}
              paid={paid}
              free={free}
              onReactivate={handleReactivate}
              onStopPayment={() => setStopPayConfirmOpen(true)}
              onMarkCancelled={() => setCancelConfirmOpen(true)}
              onDelete={() => setDeleteConfirmOpen(true)}
            />
          }
        />

        {sub.paused_at ? (
          <div className="callout-muted fs-14">
            <p className="fw-600">
              {t('detail.pausedSince', { date: formatDateValue(sub.paused_at, locale) })}
            </p>
            <p className="mt-s4">{t('detail.pausedHint')}</p>
          </div>
        ) : null}

        {!sub.cancelled_at && !sub.paused_at ? (
          <div className="callout-muted fs-14">
            <p>{free ? t('detail.freeAccountHint') : t('detail.paidAccountHint')}</p>
          </div>
        ) : null}

        {!free && sub.next_due_date && !sub.cancelled_at && !sub.paused_at ? (
          <div className="card stack-s12">
            <h3 className="fw-600">{t('detail.dueProgressTitle')}</h3>
            <DueProgressBar sub={progSub} size="md" />
          </div>
        ) : null}

        {sub.notes ? (
          <div className="card stack-s8">
            <h3 className="fw-600">{t('form.notes')}</h3>
            <p className="leading-relaxed">{sub.notes}</p>
          </div>
        ) : null}

        <AttachmentsPanel subscriptionId={sub.id} />

        <AccountMergePanel sub={sub} onChanged={() => void reload()} />

        {!free ? (
          <PaymentsPanel
            sub={sub}
            open={paymentsOpen}
            onToggleOpen={() => setPaymentsOpen((p) => !p)}
            payDate={payDate}
            setPayDate={setPayDate}
            payAmount={payAmount}
            setPayAmount={setPayAmount}
            payNote={payNote}
            setPayNote={setPayNote}
            payBusy={payBusy}
            payMsg={payMsg}
            advanceRecurring={advanceRecurring}
            setAdvanceRecurring={setAdvanceRecurring}
            payRenewalSteps={payRenewalSteps}
            setPayRenewalSteps={setPayRenewalSteps}
            onRecordPayment={handleRecordPayment}
            backfillFrom={backfillFrom}
            setBackfillFrom={setBackfillFrom}
            backfillUntil={backfillUntil}
            setBackfillUntil={setBackfillUntil}
            backfillBusy={backfillBusy}
            backfillMsg={backfillMsg}
            backfillAdvanceNext={backfillAdvanceNext}
            setBackfillAdvanceNext={setBackfillAdvanceNext}
            onBackfillPayments={handleBackfillPayments}
          />
        ) : null}

        {/* The entry form needs a paid account, but a stopped account keeps its
            history: "working" the reminder text promises it stays reviewable. */}
        {!free || payments.length > 0 ? (
          <PaymentLedger sub={sub} payments={payments} locale={locale} primaryCode={primaryCode} />
        ) : null}

        {auditLog.length > 0 ? (
          <AuditLogPanel auditLog={auditLog} onReverted={() => void reload()} />
        ) : null}

        <Link to="/" className="inline-flex fs-14 fw-500 tone-success hover-underline">
          ← {t('common.back')}
        </Link>
      </div>
    </>
  )
}

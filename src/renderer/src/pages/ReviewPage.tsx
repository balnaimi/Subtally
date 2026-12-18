import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  cancelSubscription,
  getPrimaryCurrencyCode,
  loadSubscriptions,
  markSubscriptionReviewed,
  pauseSubscription,
  type SubscriptionListRow
} from '../db/repo'
import { deleteAccountUndoably } from '../lib/undoActions'
import { formatDate, formatMoney, toFormatLocale } from '../lib/format'
import { monthlyPrimaryCost } from '../lib/monthlyCost'
import { formatUiError } from '../lib/uiErrors'
import {
  accountPaymentBadgeClass,
  accountPaymentStatus,
  accountPaymentStatusI18nKey,
  isFreeAccount
} from '../lib/subscriptionKind'
import { displayUrlForUi, websiteUrlForHref } from '../lib/siteFavicon'
import { SiteFavicon } from '../components/SiteFavicon'
import { DualCurrencyAmounts } from '../components/DualCurrencyAmounts'
import { ConfirmDialog } from '../components/ConfirmDialog'

type Outcome = 'kept' | 'paused' | 'cancelled' | 'deleted'

interface SessionSummary {
  kept: number
  paused: number
  cancelled: number
  deleted: number
  monthlyStopped: number
}

const EMPTY_SUMMARY: SessionSummary = {
  kept: 0,
  paused: 0,
  cancelled: 0,
  deleted: 0,
  monthlyStopped: 0
}

type ReviewDecision = { kind: 'cancel' | 'delete'; account: SubscriptionListRow }

export function ReviewPage() {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const collatorLocale = i18n.language === 'en' ? 'en' : 'ar'
  const [queue, setQueue] = useState<SubscriptionListRow[]>([])
  const [total, setTotal] = useState(0)
  const [primaryCode, setPrimaryCode] = useState('QAR')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<SessionSummary>(EMPTY_SUMMARY)
  const [decision, setDecision] = useState<ReviewDecision | null>(null)

  const loadQueue = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [rows, primary] = await Promise.all([
        loadSubscriptions({ subscriptionStatus: 'active' }),
        getPrimaryCurrencyCode()
      ])
      const active = rows
        .filter((row) => !row.paused_at && !row.cancelled_at)
        .sort((a, b) => {
          const ar = a.reviewed_at ?? ''
          const br = b.reviewed_at ?? ''
          if (ar !== br) return ar < br ? -1 : 1
          return a.title.localeCompare(b.title, collatorLocale)
        })
      setQueue(active)
      setTotal(active.length)
      setPrimaryCode(primary)
    } catch {
      setError(t('review.loadError'))
    } finally {
      setLoading(false)
    }
  }, [t, collatorLocale])

  useEffect(() => {
    void loadQueue()
  }, [loadQueue])

  function recordOutcome(account: SubscriptionListRow, outcome: Outcome) {
    setSummary((prev) => ({
      ...prev,
      [outcome]: prev[outcome] + 1,
      monthlyStopped: prev.monthlyStopped + (outcome === 'kept' ? 0 : monthlyPrimaryCost(account))
    }))
  }

  function removeFromQueue(id: number) {
    setQueue((prev) => prev.filter((row) => row.id !== id))
  }

  async function handleKeep(account: SubscriptionListRow) {
    setBusy(true)
    setError(null)
    try {
      await markSubscriptionReviewed(account.id)
      recordOutcome(account, 'kept')
      removeFromQueue(account.id)
    } catch (err) {
      setError(formatUiError(t, err))
    } finally {
      setBusy(false)
    }
  }

  async function handlePause(account: SubscriptionListRow) {
    setBusy(true)
    setError(null)
    try {
      await pauseSubscription(account.id)
      await markSubscriptionReviewed(account.id)
      recordOutcome(account, 'paused')
      removeFromQueue(account.id)
    } catch (err) {
      setError(formatUiError(t, err))
    } finally {
      setBusy(false)
    }
  }

  async function confirmDecision() {
    if (!decision) return
    const { kind, account } = decision
    if (kind === 'cancel') {
      await cancelSubscription(account.id)
      await markSubscriptionReviewed(account.id)
      recordOutcome(account, 'cancelled')
    } else {
      await deleteAccountUndoably(account.id, account.title)
      recordOutcome(account, 'deleted')
    }
    setDecision(null)
    removeFromQueue(account.id)
  }

  const current = queue[0] ?? null

  if (loading) {
    return (
      <div className="stack">
        <header>
          <h1 className="page-title">{t('review.title')}</h1>
          <p className="page-subtitle">{t('review.subtitle')}</p>
        </header>
        <p className="muted">{t('common.loading')}</p>
      </div>
    )
  }

  if (total === 0) {
    return (
      <div className="stack">
        <header>
          <h1 className="page-title">{t('review.title')}</h1>
          <p className="page-subtitle">{t('review.subtitle')}</p>
        </header>
        <section className="card stack-s12">
          <h2 className="card-title">{t('review.noAccountsTitle')}</h2>
          <p className="fs-14 muted">{t('review.noAccountsBody')}</p>
          <div>
            <Link to="/accounts" className="btn btn-primary no-underline">
              {t('review.backToAccounts')}
            </Link>
          </div>
        </section>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="stack">
        <header>
          <h1 className="page-title">{t('review.title')}</h1>
          <p className="page-subtitle">{t('review.subtitle')}</p>
        </header>
        <section className="card stack-s16">
          <h2 className="card-title">{t('review.doneTitle')}</h2>
          <p className="fs-14 muted">{t('review.doneBody')}</p>
          <ul className="list-disc stack-s4 fs-14">
            <li>{t('review.kept', { count: summary.kept })}</li>
            <li>{t('review.paused', { count: summary.paused })}</li>
            <li>{t('review.cancelled', { count: summary.cancelled })}</li>
            <li>{t('review.deleted', { count: summary.deleted })}</li>
          </ul>
          <p className="fs-14 fw-500">
            {t('review.monthlyStopped', {
              amount: formatMoney(summary.monthlyStopped, primaryCode, locale)
            })}
          </p>
          <div>
            <Link to="/accounts" className="btn btn-primary no-underline">
              {t('review.backToAccounts')}
            </Link>
          </div>
        </section>
      </div>
    )
  }

  const free = isFreeAccount(current)
  const payStatus = accountPaymentStatus(current)

  return (
    <div className="stack">
      <header>
        <h1 className="page-title">{t('review.title')}</h1>
        <p className="page-subtitle">{t('review.subtitle')}</p>
      </header>

      <p className="fs-13 muted">{t('review.progress', { done: total - queue.length, total })}</p>
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      <article className="card stack-s16">
        <div className="row row-start row-between gap-s12 row-wrap">
          <div className="row min-0 row-start gap-s12">
            {current.website_url?.trim() ? (
              <SiteFavicon websiteUrl={current.website_url} size="lg" className="mt-s2" />
            ) : null}
            <div className="min-0">
              <h2 className="fs-20 fw-600 break-words">{current.title}</h2>
              <div className="row row-wrap gap-s6 mt-s6">
                <span className={`tag grow-0 ${accountPaymentBadgeClass(payStatus)}`}>
                  {t(accountPaymentStatusI18nKey(payStatus))}
                </span>
                {current.category_name ? (
                  <span className="tag tag-success grow-0">{current.category_name}</span>
                ) : null}
                {current.holder?.trim() ? (
                  <span className="tag grow-0">
                    {t('detail.holder')}: {current.holder.trim()}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="stack-s8">
          <p className="fs-14 muted">
            {current.reviewed_at
              ? t('review.lastReviewed', { date: formatDate(current.reviewed_at, locale) })
              : t('review.neverReviewed')}
          </p>
          {current.account_label?.trim() ? (
            <p className="fs-14 muted" dir="ltr">
              {t('detail.loginEmail')}: {current.account_label.trim()}
            </p>
          ) : null}
          {current.login_username?.trim() ? (
            <p className="fs-14 muted" dir="ltr">
              {t('detail.loginUsername')}: {current.login_username.trim()}
            </p>
          ) : null}
          {current.website_url ? (
            <a
              href={websiteUrlForHref(current.website_url) ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <span dir="ltr" className="min-0 truncate fw-500">
                {displayUrlForUi(current.website_url)}
              </span>
            </a>
          ) : null}
          {!free ? (
            <div className="fs-14">
              <DualCurrencyAmounts
                originalAmount={current.amount_original}
                originalCode={current.currency_code}
                approxAmount={current.amount_qar_snapshot}
                approxCode={primaryCode}
              />
            </div>
          ) : null}
          {current.notes ? <p className="pre-wrap leading-relaxed fs-14">{current.notes}</p> : null}
        </div>

        <div className="row row-wrap gap-s8 bordered-t bordered pt-s12">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => void handleKeep(current)}
          >
            {t('review.keep')}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => void handlePause(current)}
          >
            {t('review.pause')}
          </button>
          <Link to={`/sub/${current.id}`} className="btn btn-secondary no-underline">
            {t('review.open')}
          </Link>
        </div>

        <div className="row row-wrap gap-s8">
          {!free ? (
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy}
              onClick={() => setDecision({ kind: 'cancel', account: current })}
            >
              {t('review.cancelSubscription')}
            </button>
          ) : null}
          <button
            type="button"
            className={free ? 'btn btn-danger' : 'btn btn-ghost tone-danger'}
            disabled={busy}
            onClick={() => setDecision({ kind: 'delete', account: current })}
          >
            {t('review.deleteAccount')}
          </button>
        </div>
      </article>

      <ConfirmDialog
        open={decision !== null}
        title={
          decision?.kind === 'cancel'
            ? t('review.cancelConfirmTitle')
            : t('review.deleteConfirmTitle')
        }
        message={
          decision?.kind === 'cancel'
            ? t('review.cancelConfirmBody', { title: decision.account.title })
            : t('review.deleteConfirmBody', { title: decision?.account.title ?? '' })
        }
        variant="danger"
        confirmLabel={
          decision?.kind === 'cancel'
            ? t('review.cancelConfirmButton')
            : t('review.deleteConfirmButton')
        }
        onCancel={() => setDecision(null)}
        onConfirm={confirmDecision}
      />
    </div>
  )
}

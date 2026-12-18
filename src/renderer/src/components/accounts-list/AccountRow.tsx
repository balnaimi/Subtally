import { useTranslation } from 'react-i18next'
import { subscriptionNeedsPaidAttention, type SubscriptionListRow } from '../../db/repo'
import { parseTags } from '../../lib/tags'
import { formatDate, type FormatLocale } from '../../lib/format'
import { subscriptionBillingPeriodLine } from '../../lib/billingPeriodLabel'
import {
  accountPaymentStatus,
  accountPaymentStatusI18nKey,
  billingModelI18nKey,
  isFreeAccount
} from '../../lib/subscriptionKind'
import {
  computeDueProgress,
  dueListRowHighlightClass,
  dueToneTextClass,
  dueProgressTone,
  relativeDueCaption
} from '../../lib/dueProgress'
import { DualCurrencyAmounts } from '../DualCurrencyAmounts'
import { DueProgressBar } from '../DueProgressBar'
import { Icon } from '../../icons'
import { PinToggleButton } from '../PinToggleButton'
import { SiteFavicon } from '../SiteFavicon'
import { categoryTagClass, payBadgeClass, progressInput } from './helpers'

export function AccountRow({
  s,
  primaryCode,
  locale,
  onOpen,
  onConfirmPaid,
  onTogglePin,
  onFilterByTag,
  onFilterByEmail
}: {
  s: SubscriptionListRow
  primaryCode: string
  locale: FormatLocale
  onOpen: (id: number) => void
  onConfirmPaid: (e: React.MouseEvent, id: number) => void
  onTogglePin: (id: number, pinned: boolean) => void
  onFilterByTag: (tag: string) => void
  onFilterByEmail: (email: string) => void
}) {
  const { t } = useTranslation()
  const free = isFreeAccount(s)
  const prog = free ? null : computeDueProgress(progressInput(s))
  const tone = prog ? dueProgressTone(prog) : null
  const needsPaid = subscriptionNeedsPaidAttention(s)
  const tagClass = categoryTagClass(s.category_id)
  const billingPeriod = subscriptionBillingPeriodLine(s, t)
  const showApprox =
    !free &&
    s.amount_qar_snapshot != null &&
    s.currency_code.toUpperCase() !== primaryCode.toUpperCase()

  function billingLabel(model: string) {
    return t(billingModelI18nKey(model))
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`panel-row ${needsPaid ? 'ring-needs-pay' : ''} ${tone ? dueListRowHighlightClass(tone) : ''}`.trim()}
      onClick={() => onOpen(s.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(s.id)
        }
      }}
    >
      <div className="row min-0 gap-s8 lg-col-span-1">
        <PinToggleButton
          pinned={Boolean(s.is_pinned)}
          variant="compact"
          onToggle={() => onTogglePin(s.id, Boolean(s.is_pinned))}
        />
        {s.website_url?.trim() ? (
          <SiteFavicon websiteUrl={s.website_url} size="sm" className="sq-s28 grow-0" />
        ) : (
          <span className="row sq-s28 grow-0 row-center-x r-sm bg-surface-2 fs-10 fw-700 muted">
            {s.title.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-0 grow">
          <div className="row min-0 row-wrap gap-s6">
            <span className="truncate fs-14 fw-500">{s.title}</span>
            {s.category_name ? (
              <span className={`tag grow-0 ${tagClass}`}>{s.category_name}</span>
            ) : null}
            {parseTags(s.tags).map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag tag-success grow-0"
                onClick={(e) => {
                  e.stopPropagation()
                  onFilterByTag(tag)
                }}
              >
                {tag}
              </button>
            ))}
          </div>
          <div className="mt-s2 row min-0 row-wrap colgap-s8 rowgap-s0 fs-11 muted">
            {s.account_label?.trim() ? (
              <button
                type="button"
                dir="ltr"
                className="max-w-full truncate hover-underline"
                onClick={(e) => {
                  e.stopPropagation()
                  onFilterByEmail(s.account_label!.trim())
                }}
              >
                {s.account_label.trim()}
              </button>
            ) : null}
            {s.holder?.trim() ? (
              <span className="max-w-full truncate">
                {t('detail.holder')}: {s.holder.trim()}
              </span>
            ) : null}
            {!free ? <span className="grow-0">{billingLabel(s.billing_model)}</span> : null}
          </div>
          {!free && s.next_due_date ? (
            <div className="mt-s4 max-w-xs">
              <DueProgressBar sub={progressInput(s)} size="sm" showCaption={false} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="hidden center-text fs-11 lg-block">
        {free ? (
          <span className={`tag ${payBadgeClass(accountPaymentStatus(s))}`}>
            {t(accountPaymentStatusI18nKey(accountPaymentStatus(s)))}
          </span>
        ) : (
          <span className="clamp-2">{billingPeriod ?? billingLabel(s.billing_model)}</span>
        )}
      </div>

      <div className="row row-between gap-s8 lg-block lg-center-text">
        {free ? (
          <span className="soft lg-center-text">—</span>
        ) : (
          <DualCurrencyAmounts
            size="xs"
            originalAmount={s.amount_original}
            originalCode={s.currency_code}
            approxAmount={showApprox ? s.amount_qar_snapshot : null}
            approxCode={primaryCode}
            className="lg-items-center"
          />
        )}
      </div>

      <div className="row row-between gap-s8 fs-11 lg-block lg-center-text">
        {free || !s.next_due_date ? (
          <span className="soft">—</span>
        ) : (
          <div>
            <div className="fw-500">{formatDate(s.next_due_date, locale)}</div>
            {prog && tone ? (
              <div className={`${dueToneTextClass(tone)}`}>{relativeDueCaption(t, prog)}</div>
            ) : null}
          </div>
        )}
      </div>

      <div
        className="row row-between gap-s8 lg-justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {needsPaid ? (
          <button
            type="button"
            className="btn btn-primary min-h-s28 px-s8 py-s2 fs-11"
            onClick={(e) => void onConfirmPaid(e, s.id)}
          >
            {t('home.markPaid')}
          </button>
        ) : s.paused_at ? (
          // A paused account is not overdue and not active — say so, so the row
          // never looks like it was forgotten.
          <span className="status-warn py-s2 fs-10">
            <span className="sq-s6 r-full bg-warning-soft" aria-hidden />
            {t('list.statusPaused')}
          </span>
        ) : free || !tone || tone === 'safe' ? (
          <span className="status-active py-s2 fs-10">
            <span className="sq-s6 r-full bg-success-soft" aria-hidden />
            {t('list.summaryActive')}
          </span>
        ) : tone === 'overdue' || tone === 'due' ? (
          <span className="status-danger py-s2 fs-10">
            <span className="sq-s6 r-full bg-danger-soft" aria-hidden />
            {t('list.summaryOverdue')}
          </span>
        ) : (
          <span className="status-warn py-s2 fs-10">
            <span className="sq-s6 r-full bg-warning-soft" aria-hidden />
            {t('list.summaryDueSoon')}
          </span>
        )}
        <Icon name="chevron" size={16} className="muted lg-hidden" />
      </div>

      <Icon name="chevron" size={16} className="muted hidden lg-block" />
    </div>
  )
}

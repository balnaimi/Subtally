import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { SubscriptionListRow } from '../../db/repo'
import { formatDate, type FormatLocale } from '../../lib/format'
import { parseTags } from '../../lib/tags'
import { DualCurrencyAmounts } from '../DualCurrencyAmounts'
import { SiteFavicon } from '../SiteFavicon'
import { displayUrlForUi, websiteUrlForHref } from '../../lib/siteFavicon'
import {
  accountPaymentStatus,
  accountPaymentStatusI18nKey,
  accountPaymentBadgeClass
} from '../../lib/subscriptionKind'
import { platformTypeI18nKey, recoveryKindI18nKey } from '../../lib/platformIdentity'
import { AccountPinControl } from '../AccountMergePanel'

export function DetailHeader({
  sub,
  locale,
  free,
  needsPaid,
  payStatus,
  primaryCode,
  copiedKey,
  onCopy,
  onMarkPaid,
  onChanged,
  actions
}: {
  sub: SubscriptionListRow
  locale: FormatLocale
  free: boolean
  needsPaid: boolean
  payStatus: ReturnType<typeof accountPaymentStatus>
  primaryCode: string
  copiedKey: string | null
  onCopy: (text: string, key: string) => void
  onMarkPaid: () => void
  onChanged: () => void
  actions: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="row gap-s16 row-start row-between">
      <div className="min-0 grow col gap-s12 start-text">
        <div className="row full gap-s12 row-start">
          {sub.website_url?.trim() ? (
            <SiteFavicon websiteUrl={sub.website_url} size="lg" className="mt-s2" />
          ) : null}
          <div className="min-0 grow stack-s8 start-text">
            <h1 className="page-title break-words">{sub.title}</h1>
            {sub.cancelled_at ? (
              <div className="callout-muted fs-14">
                <p className="fw-500">{t('detail.cancelledBannerTitle')}</p>
                <p className="mt-s4">
                  {t('detail.cancelledBannerBody', {
                    date: formatDate(sub.cancelled_at, locale)
                  })}
                </p>
                <Link
                  to="/accounts?tab=deleted"
                  className="mt-s8 inline-block fs-14 fw-500 tone-success hover-underline"
                >
                  {t('detail.cancelledBannerLink')}
                </Link>
              </div>
            ) : null}
            {sub.trial_ends_on ? (
              <div className="callout-muted fs-14">
                <p className="fw-500">{t('detail.trialBannerTitle')}</p>
                <p className="mt-s4">
                  {t('detail.trialBannerBody', { date: formatDate(sub.trial_ends_on, locale) })}
                </p>
              </div>
            ) : null}
            {sub.renewal_cancelled ? (
              <div className="r-md bordered bordered-warning bg-warning-soft px-s12 py-s8 fs-14">
                <p className="fw-500">{t('detail.renewalCancelledTitle')}</p>
                <p className="mt-s4">{t('detail.renewalCancelledBody')}</p>
              </div>
            ) : null}
            {parseTags(sub.tags).length > 0 ? (
              <div className="row row-wrap gap-s6">
                <span className="fs-14 muted">{t('form.tags')}:</span>
                {parseTags(sub.tags).map((tag) => (
                  <span key={tag} className="tag tag-success">
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="row full row-wrap gap-s8">
              <span className={`tag grow-0 nowrap ${accountPaymentBadgeClass(payStatus)}`}>
                {t(accountPaymentStatusI18nKey(payStatus))}
              </span>
              <span className="tag tag-success grow-0 nowrap">
                {t(platformTypeI18nKey(sub.platform_type ?? 'website'))}
              </span>
            </div>
            {sub.login_username?.trim() ? (
              <p className="fs-14 muted" dir="ltr">
                {t('detail.loginUsername')}: {sub.login_username.trim()}
              </p>
            ) : null}
            {sub.account_label?.trim() ? (
              <p className="fs-14 muted" dir="ltr">
                {t('detail.loginEmail')}: {sub.account_label.trim()}
              </p>
            ) : null}
            {sub.login_phone?.trim() ? (
              <p className="fs-14 muted" dir="ltr">
                {t('detail.loginPhone')}: {sub.login_phone.trim()}
              </p>
            ) : null}
            {sub.recovery_contact?.trim() && sub.recovery_contact_kind ? (
              <p className="fs-14 muted" dir="ltr">
                {t('detail.recoveryContact')} ({t(recoveryKindI18nKey(sub.recovery_contact_kind))}):{' '}
                {sub.recovery_contact.trim()}
              </p>
            ) : null}
            {sub.holder?.trim() ? (
              <p className="fs-14 muted">
                {t('detail.holder')}: {sub.holder.trim()}
              </p>
            ) : null}
            <p className="fs-14 muted">
              {sub.category_name ?? '—'}
              {!free && sub.next_due_date
                ? ` · ${t('list.nextDue')}: ${formatDate(sub.next_due_date, locale)}`
                : ''}
              {sub.start_date
                ? ` · ${free ? t('detail.freeCreatedAt') : t('form.startDate')}: ${formatDate(sub.start_date, locale)}`
                : ''}
            </p>
            {!free ? (
              <div className="fs-14">
                <DualCurrencyAmounts
                  originalAmount={sub.amount_original}
                  originalCode={sub.currency_code}
                  approxAmount={sub.amount_qar_snapshot}
                  approxCode={primaryCode}
                />
              </div>
            ) : null}
            {sub.website_url ? (
              <a
                href={websiteUrlForHref(sub.website_url) ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <span dir="ltr" className="min-0 truncate fw-500">
                  {displayUrlForUi(sub.website_url)}
                </span>
              </a>
            ) : null}
            {!sub.cancelled_at ? (
              <AccountPinControl sub={sub} onChanged={onChanged} className="max-w-md" />
            ) : null}
          </div>
        </div>
        <div className="row row-wrap gap-s8 pt-s4">
          <button
            type="button"
            className="btn btn-secondary fs-12"
            onClick={() => void onCopy(sub.title, 'title')}
          >
            {copiedKey === 'title' ? t('detail.copied') : t('detail.copyTitle')}
          </button>
          {sub.next_due_date ? (
            <button
              type="button"
              className="btn btn-secondary fs-12"
              onClick={() => void onCopy(sub.next_due_date!, 'due')}
            >
              {copiedKey === 'due' ? t('detail.copied') : t('detail.copyDue')}
            </button>
          ) : null}
          {sub.website_url ? (
            <button
              type="button"
              className="btn btn-secondary fs-12"
              onClick={() => void onCopy(sub.website_url!, 'url')}
            >
              {copiedKey === 'url' ? t('detail.copied') : t('detail.copyUrl')}
            </button>
          ) : null}
          {sub.account_label?.trim() ? (
            <button
              type="button"
              className="btn btn-secondary fs-12"
              onClick={() => void onCopy(sub.account_label!.trim(), 'email')}
            >
              {copiedKey === 'email' ? t('detail.copied') : t('detail.copyEmail')}
            </button>
          ) : null}
          {sub.login_username?.trim() ? (
            <button
              type="button"
              className="btn btn-secondary fs-12"
              onClick={() => void onCopy(sub.login_username!.trim(), 'user')}
            >
              {copiedKey === 'user' ? t('detail.copied') : t('detail.copyUsername')}
            </button>
          ) : null}
          {sub.login_phone?.trim() ? (
            <button
              type="button"
              className="btn btn-secondary fs-12"
              onClick={() => void onCopy(sub.login_phone!.trim(), 'phone')}
            >
              {copiedKey === 'phone' ? t('detail.copied') : t('detail.copyPhone')}
            </button>
          ) : null}
          {needsPaid ? (
            <button
              type="button"
              className="btn btn-primary fs-12"
              onClick={() => void onMarkPaid()}
            >
              {t('home.markPaid')}
            </button>
          ) : null}
        </div>
        {needsPaid ? <p className="callout-warning fs-14">{t('detail.needsPaidHint')}</p> : null}
      </div>
      {actions}
    </div>
  )
}

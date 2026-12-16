import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { SubscriptionListRow } from '../db/repo'
import { subscriptionBillingPeriodLine } from '../lib/billingPeriodLabel'
import {
  accountPaymentStatus,
  accountPaymentStatusI18nKey,
  isFreeAccount
} from '../lib/subscriptionKind'
import { platformTypeI18nKey } from '../lib/platformIdentity'
import { formatDate, formatMoney, toFormatLocale } from '../lib/format'
import { SiteFavicon } from './SiteFavicon'

type Props = {
  accounts: SubscriptionListRow[]
}

export function HomeRecentAccountsPanel({ accounts }: Props) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const nav = useNavigate()

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('home.recentAccountsTitle')}</h2>
          <p className="mt-s2 fs-12 muted">{t('home.recentAccountsSubtitle')}</p>
        </div>
        <Link to="/accounts" className="btn btn-ghost min-h-s32 fs-12 no-underline">
          {t('home.viewAccounts')}
        </Link>
      </div>

      {accounts.length === 0 ? (
        <p className="px-s16 py-s24 fs-14 muted">{t('home.recentAccountsEmpty')}</p>
      ) : (
        <ul className="divide-y">
          {accounts.map((s) => {
            const period = subscriptionBillingPeriodLine(s, t)
            const statusKey = accountPaymentStatusI18nKey(accountPaymentStatus(s))
            const meta = [
              t(statusKey),
              period,
              s.category_name,
              t(platformTypeI18nKey(s.platform_type ?? 'website'))
            ]
              .filter(Boolean)
              .join(' · ')

            return (
              <li key={s.id}>
                <button
                  type="button"
                  className="panel-row full start-text"
                  onClick={() => nav(`/sub/${s.id}`)}
                >
                  <SiteFavicon websiteUrl={s.website_url} size="xs" className="grow-0" />
                  <span className="min-0 grow">
                    <span className="block truncate fs-14 fw-500">{s.title}</span>
                    <span className="block truncate fs-11 muted">
                      {t('home.addedOn', { date: formatDate(s.created_at, locale) })}
                      {meta ? ` · ${meta}` : null}
                    </span>
                  </span>
                  {!isFreeAccount(s) ? (
                    <span className="grow-0 fs-12 fw-600">
                      {formatMoney(s.amount_original, s.currency_code, locale)}
                    </span>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

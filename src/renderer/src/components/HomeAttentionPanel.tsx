import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { HomeCardStat, SubscriptionListRow } from '../db/repo'
import { subscriptionNeedsPaidAttention } from '../db/repo'
import { creditCardPrimaryLine } from '../lib/creditCardDisplay'
import {
  computeDueProgress,
  dueProgressTone,
  dueToneTextClass,
  relativeDueCaption,
  type DueProgressInput
} from '../lib/dueProgress'
import { tCardBrand } from '../lib/i18nLabels'
import { formatDate, formatMoney, toFormatLocale } from '../lib/format'
import { SiteFavicon } from './SiteFavicon'

function progressInput(s: SubscriptionListRow): DueProgressInput {
  return {
    next_due_date: s.next_due_date,
    start_date: s.start_date,
    billing_model: s.billing_model,
    interval_unit: s.interval_unit,
    interval_months: s.interval_months,
    interval_count: Math.max(1, s.interval_count ?? 1)
  }
}

export type ExpiringCardRow = HomeCardStat & {
  linkedAccounts: Array<{ id: number; title: string }>
}

type Props = {
  dueToday: SubscriptionListRow[]
  dueSoon: SubscriptionListRow[]
  trialEnding: SubscriptionListRow[]
  expiringCards: ExpiringCardRow[]
  onMarkPaid: (e: React.MouseEvent, id: number) => void
}

export function HomeAttentionPanel({
  dueToday,
  dueSoon,
  trialEnding,
  expiringCards,
  onMarkPaid
}: Props) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const nav = useNavigate()
  const hasItems =
    dueToday.length > 0 || dueSoon.length > 0 || trialEnding.length > 0 || expiringCards.length > 0

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('home.actionsTitle')}</h2>
          <p className="mt-s2 fs-12 muted">{t('home.actionsSubtitle')}</p>
        </div>
        <Link to="/accounts" className="btn btn-ghost min-h-s32 fs-12 no-underline">
          {t('home.viewAccounts')}
        </Link>
      </div>

      {!hasItems ? (
        <p className="px-s16 py-s24 fs-14 muted">{t('home.actionsEmpty')}</p>
      ) : (
        <ul className="divide-y">
          {dueToday.map((s) => {
            const prog = computeDueProgress(progressInput(s))
            const tone = prog ? dueProgressTone(prog) : null
            const needsPaid = subscriptionNeedsPaidAttention(s)
            return (
              <li key={`today-${s.id}`}>
                <div className="panel-row row-danger">
                  <button
                    type="button"
                    className="row min-0 grow gap-s8 start-text"
                    onClick={() => nav(`/sub/${s.id}`)}
                  >
                    <SiteFavicon websiteUrl={s.website_url} size="xs" className="grow-0" />
                    <span className="min-0 grow">
                      <span className="block truncate fs-14 fw-500">{s.title}</span>
                      <span className="block fs-11 muted">
                        {formatDate(s.next_due_date, locale)} ·{' '}
                        {formatMoney(s.amount_original, s.currency_code, locale)}
                        {prog && tone ? (
                          <span className={`ms-s4 ${dueToneTextClass(tone)}`}>
                            · {relativeDueCaption(t, prog)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                  {needsPaid ? (
                    <button
                      type="button"
                      className="btn btn-primary grow-0 min-h-s28 px-s10 py-s4 fs-11"
                      onClick={(e) => onMarkPaid(e, s.id)}
                    >
                      {t('home.markPaid')}
                    </button>
                  ) : null}
                </div>
              </li>
            )
          })}

          {dueSoon.map((s) => {
            const prog = computeDueProgress(progressInput(s))
            const tone = prog ? dueProgressTone(prog) : null
            return (
              <li key={`soon-${s.id}`}>
                <button
                  type="button"
                  className="panel-row row-warn full start-text"
                  onClick={() => nav(`/sub/${s.id}`)}
                >
                  <SiteFavicon websiteUrl={s.website_url} size="xs" className="grow-0" />
                  <span className="min-0 grow">
                    <span className="block truncate fs-14 fw-500">{s.title}</span>
                    <span className="block fs-11 muted">
                      {t('home.dueSoonLine', { date: formatDate(s.next_due_date, locale) })}
                      {prog && tone ? (
                        <span className={`ms-s4 ${dueToneTextClass(tone)}`}>
                          · {relativeDueCaption(t, prog)}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className="grow-0 fs-12 fw-600">
                    {formatMoney(s.amount_original, s.currency_code, locale)}
                  </span>
                </button>
              </li>
            )
          })}

          {trialEnding.map((s) => (
            <li key={`trial-${s.id}`}>
              <button
                type="button"
                className="panel-row row-warn full start-text"
                onClick={() => nav(`/sub/${s.id}`)}
              >
                <SiteFavicon websiteUrl={s.website_url} size="xs" className="grow-0" />
                <span className="min-0 grow">
                  <span className="block truncate fs-14 fw-500">{s.title}</span>
                  <span className="block fs-11 muted">
                    {t('home.trialEndingLine', { date: formatDate(s.trial_ends_on, locale) })}
                  </span>
                </span>
              </button>
            </li>
          ))}

          {expiringCards.map((c) => {
            const linkedNames = c.linkedAccounts.map((a) => a.title).join(t('common.listSeparator'))
            return (
              <li key={`card-${c.id}`}>
                <Link to="/payments" className="panel-row row-warn no-underline">
                  <span className="row sq-s28 grow-0 row-center-x r-sm bg-warning-soft fs-12 fw-700 tone-warning">
                    !
                  </span>
                  <span className="min-0 grow">
                    <span className="block truncate fs-14 fw-500">
                      {creditCardPrimaryLine(
                        {
                          id: c.id,
                          brand: c.brand,
                          last4: c.last4,
                          exp_month: c.exp_month,
                          exp_year: c.exp_year,
                          description: c.description,
                          created_at: '',
                          updated_at: ''
                        },
                        tCardBrand(t, c.brand)
                      )}
                    </span>
                    <span className="block fs-11 muted">{t('home.cardExpiryLine')}</span>
                    {linkedNames ? (
                      <span className="block truncate fs-11 muted">
                        {t('home.cardLinkedAccounts', { names: linkedNames })}
                      </span>
                    ) : null}
                  </span>
                  <span className="grow-0 fs-11 fw-500 tone-warning">
                    {t('payment.expiresShort', { m: c.exp_month, y: c.exp_year })}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { creditCardPrimaryLine } from '../lib/creditCardDisplay'
import { tCardBrand, tPaymentService } from '../lib/i18nLabels'
import { formatDate, formatMoney, toFormatLocale } from '../lib/format'
import type { HomeCardStat, HomeRecentPaymentRow, HomeWalletStat } from '../db/repo'

type Props = {
  primaryCode: string
  wallets: HomeWalletStat[]
  cards: HomeCardStat[]
  recentPayments: HomeRecentPaymentRow[]
}

export function HomePaymentsSnapshot({ primaryCode, wallets, cards, recentPayments }: Props) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)

  return (
    <div className="stack-s16">
      <section className="panel">
        <div className="panel-head">
          <h2 className="card-title">{t('home.paymentsSnapshot')}</h2>
          <Link to="/payments" className="btn btn-ghost min-h-s32 fs-12 no-underline">
            {t('home.viewPayments')}
          </Link>
        </div>
        <div className="stack-s8 px-s12 pb-s12">
          {wallets.length === 0 && cards.length === 0 ? (
            <p className="py-s8 fs-14 muted">{t('home.paymentsEmpty')}</p>
          ) : (
            <>
              {wallets.slice(0, 3).map((w) => (
                <div key={w.id} className="row row-between gap-s8 r-md bordered px-s10 py-s6 fs-12">
                  <div className="min-0">
                    <p className="truncate fw-500">{tPaymentService(t, w.service_code)}</p>
                    <p className="truncate muted">{w.account_text}</p>
                  </div>
                  <span className="grow-0 fw-500">
                    {formatMoney(w.projectedNextMonth, primaryCode, locale)}
                  </span>
                </div>
              ))}
              {cards.slice(0, 2).map((c) => (
                <div key={c.id} className="row row-between gap-s8 r-md bordered px-s10 py-s6 fs-12">
                  <p className="min-0 truncate fw-500">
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
                  </p>
                  <span className="grow-0 muted">
                    {t('payment.expiresShort', { m: c.exp_month, y: c.exp_year })}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="card-title">{t('home.recentPayments')}</h2>
        </div>
        {recentPayments.length === 0 ? (
          <p className="px-s16 py-s16 fs-14 muted">{t('home.noRecentPayments')}</p>
        ) : (
          <ul className="divide-y">
            {recentPayments.slice(0, 5).map((row) => (
              <li key={row.id} className="row row-between gap-s8 px-s12 py-s8 fs-12">
                <div className="min-0">
                  <p className="truncate fw-500">{row.subscription_title}</p>
                  <p className="muted">{formatDate(row.paid_at, locale)}</p>
                </div>
                <span className="grow-0 fw-600 tone-success">
                  {row.amount_qar != null
                    ? formatMoney(row.amount_qar, primaryCode, locale)
                    : row.amount_original != null && row.currency
                      ? formatMoney(row.amount_original, row.currency, locale)
                      : '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

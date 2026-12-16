import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { SubscriptionListRow } from '../db/repo'
import { Icon } from '../icons'
import { SiteFavicon } from './SiteFavicon'

type Props = {
  accounts: SubscriptionListRow[]
}

export function HomePinnedAccountsPanel({ accounts }: Props) {
  const { t } = useTranslation()
  const nav = useNavigate()

  if (accounts.length === 0) return null

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="card-title">{t('home.pinnedAccountsTitle')}</h2>
          <p className="mt-s2 fs-12 muted">{t('home.pinnedAccountsSubtitle')}</p>
        </div>
        <Link to="/accounts" className="btn btn-ghost min-h-s32 fs-12 no-underline">
          {t('home.viewAccounts')}
        </Link>
      </div>

      <ul className="divide-y">
        {accounts.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className="panel-row full start-text"
              onClick={() => nav(`/sub/${s.id}`)}
            >
              <span className="row sq-s28 grow-0 row-center-x fs-14 tone-warning" aria-hidden>
                <Icon name="star" size={14} />
              </span>
              <SiteFavicon websiteUrl={s.website_url} size="xs" className="grow-0" />
              <span className="min-0 grow">
                <span className="block truncate fs-14 fw-500">{s.title}</span>
                {s.account_label?.trim() ? (
                  <span className="block truncate fs-11 muted" dir="ltr">
                    {s.account_label.trim()}
                  </span>
                ) : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

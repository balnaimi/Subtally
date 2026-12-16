import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  getPrimaryCurrencyCode,
  loadSubscriptionsCancelled,
  reactivateSubscription,
  type SubscriptionListRow
} from '../db/repo'
import { DualCurrencyAmounts } from './DualCurrencyAmounts'
import { formatDate, toFormatLocale } from '../lib/format'
import { SiteFavicon } from './SiteFavicon'

export function CancelledAccountsTab() {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const nav = useNavigate()
  const [rows, setRows] = useState<SubscriptionListRow[]>([])
  const [primary, setPrimary] = useState('QAR')
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const [list, prim] = await Promise.all([
        loadSubscriptionsCancelled(),
        getPrimaryCurrencyCode()
      ])
      setRows(list)
      setPrimary(prim)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  async function onReactivate(e: React.MouseEvent, id: number) {
    e.stopPropagation()
    await reactivateSubscription(id)
    void reload()
  }

  if (loading) {
    return <p className="muted">{t('common.loading')}</p>
  }

  if (rows.length === 0) {
    return <p className="muted">{t('cancelled.empty')}</p>
  }

  return (
    <ul className="stack-s12">
      {rows.map((s) => (
        <li key={s.id} className="card row gap-s12 row-between">
          <button
            type="button"
            className="min-0 grow start-text"
            onClick={() => nav(`/sub/${s.id}`)}
          >
            <span className="row full row-start gap-s8">
              {s.website_url?.trim() ? (
                <SiteFavicon websiteUrl={s.website_url} size="sm" className="mt-s2 grow-0" />
              ) : null}
              <span className="min-0 grow">
                <span className="fw-600">{s.title}</span>
                {s.account_label?.trim() ? (
                  <span className="mt-s2 block fs-12 muted">{s.account_label.trim()}</span>
                ) : null}
                <span className="mt-s4 block fs-12 muted">
                  {t('cancelled.markedOn', { date: formatDate(s.cancelled_at, locale) })}
                </span>
                <div className="mt-s8 fs-12">
                  <DualCurrencyAmounts
                    size="sm"
                    originalAmount={s.amount_original}
                    originalCode={s.currency_code}
                    approxAmount={s.amount_qar_snapshot}
                    approxCode={primary}
                  />
                </div>
              </span>
            </span>
          </button>
          <div className="row grow-0 row-wrap gap-s8">
            <button
              type="button"
              className="btn btn-primary fs-14"
              onClick={(e) => void onReactivate(e, s.id)}
            >
              {t('cancelled.reactivate')}
            </button>
            <Link to={`/sub/${s.id}`} className="btn btn-secondary fs-14">
              {t('common.details')}
            </Link>
          </div>
        </li>
      ))}
    </ul>
  )
}

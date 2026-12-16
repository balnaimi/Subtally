import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { SubscriptionForm } from '../components/SubscriptionForm'
import { useFxManager } from '../hooks/useFx'
import {
  getPrimaryCurrencyCode,
  getSubscription,
  loadCategories,
  updateSubscription
} from '../db/repo'
import { defaultFormValues, formToRow, subscriptionToForm } from '../lib/formMappers'
import { formatDate, toFormatLocale } from '../lib/format'
import type { SubscriptionFormValues } from '../types'

export function EditSubscriptionPage() {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const { id } = useParams<{ id: string }>()
  const nav = useNavigate()
  const { fx, hydrate, refresh } = useFxManager()
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([])
  const [primaryCode, setPrimaryCode] = useState('QAR')
  const [initial, setInitial] = useState<SubscriptionFormValues | null>(null)
  const [existingId, setExistingId] = useState<number | null>(null)
  const [cancelledAt, setCancelledAt] = useState<string | null>(null)
  const reloadMeta = useCallback(async () => {
    const cats = await loadCategories()
    setCategories(cats)
  }, [])

  useEffect(() => {
    void hydrate()
    void reloadMeta()
    getPrimaryCurrencyCode()
      .then(setPrimaryCode)
      .catch(() => {
        /* keep the default currency */
      })
  }, [hydrate, reloadMeta])

  useEffect(() => {
    if (!id) return
    void (async () => {
      const sid = parseInt(id, 10)
      const sub = await getSubscription(sid)
      if (sub) {
        setInitial(subscriptionToForm(sub))
        setExistingId(sub.id)
        setCancelledAt(sub.cancelled_at)
      } else {
        setInitial(defaultFormValues())
        setExistingId(null)
        setCancelledAt(null)
      }
    })()
  }, [id])

  async function onSubmit(
    values: SubscriptionFormValues,
    info: { primary: number; fxFactor: number; fxAt: string | null }
  ) {
    if (!id || existingId == null) return
    const sub = await getSubscription(parseInt(id, 10))
    const row = formToRow(values, info.primary, info.fxFactor, info.fxAt, sub)
    await updateSubscription(existingId, row)
    nav(`/sub/${id}`)
  }

  if (!initial) {
    return <p className="muted">{t('common.loading')}</p>
  }

  return (
    <div className="stack">
      <header>
        <h1 className="page-title">{t('form.editTitle')}</h1>
      </header>
      {cancelledAt ? (
        <div className="callout-muted fs-14">
          <p className="fw-500">
            {t('form.editCancelledHint', { date: formatDate(cancelledAt, locale) })}
          </p>
          <p className="mt-s4">{t('form.editCancelledHintBody')}</p>
        </div>
      ) : null}
      <SubscriptionForm
        key={id}
        initial={initial}
        categories={categories}
        primaryCurrencyCode={primaryCode}
        fx={fx}
        onFetchFx={() => refresh()}
        onMetaUpdated={reloadMeta}
        onSubmit={onSubmit}
        onCancel={() => nav(-1)}
        excludeId={existingId ?? undefined}
      />
    </div>
  )
}

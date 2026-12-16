import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SubscriptionFormValues } from '../types'
import type { FxState } from '../lib/fxState'
import { formatUiError } from '../lib/uiErrors'
import { addCategory, ensureTagsExist } from '../db/repo'
import { listCurrenciesSorted } from '../lib/currenciesData'
import { tCurrency } from '../lib/i18nLabels'
import { parseTags } from '../lib/tags'
import { toFormatLocale } from '../lib/format'
import { applyPayMode, computePrimaryPreview } from './subscription-form/formLogic'
import { useFormOptions, useSimilarSubscriptions } from './subscription-form/useFormOptions'
import { PayModeToggle } from './subscription-form/PayModeToggle'
import {
  BillingTypeSelect,
  FreeCreatedAtField,
  NotesField,
  PaidBlockedBanner,
  TitleField
} from './subscription-form/BillingTypeSelect'
import { IdentityFields } from './subscription-form/IdentityFields'
import { CategoryPicker } from './subscription-form/CategoryPicker'
import { PaymentMethodPicker } from './subscription-form/PaymentMethodPicker'
import { TagsField } from './subscription-form/TagsField'
import { AutoRenewToggle, RecurrenceFields } from './subscription-form/RecurrenceFields'
import { AmountCurrencyFields, FxPrimaryCard } from './subscription-form/AmountCurrencyFields'
import { LifecycleDates } from './subscription-form/LifecycleDates'
import { TrialRenewalFields } from './subscription-form/TrialRenewalFields'
import { DuplicatesNotice } from './subscription-form/DuplicatesNotice'

interface SubscriptionFormProps {
  initial: SubscriptionFormValues
  categories: { id: number; name: string }[]
  primaryCurrencyCode: string
  fx: FxState
  onFetchFx: () => Promise<void>
  onMetaUpdated: () => Promise<void>
  onSubmit: (
    values: SubscriptionFormValues,
    primaryInfo: { primary: number; fxFactor: number; fxAt: string | null }
  ) => Promise<void>
  onCancel: () => void
  submitLabel?: string
  /** When set with `blockPaidWithoutMethods`, blocks saving a paid account without a payment method. */
  paymentMethodCount?: number | null
  blockPaidWithoutMethods?: boolean
  /** When editing, pass subscription id to exclude from duplicate check. */
  excludeId?: number
}

export function SubscriptionForm({
  initial,
  categories,
  primaryCurrencyCode,
  fx,
  onFetchFx,
  onMetaUpdated,
  onSubmit,
  onCancel,
  submitLabel,
  paymentMethodCount = null,
  blockPaidWithoutMethods = false,
  excludeId
}: SubscriptionFormProps) {
  const { t, i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const [v, setV] = useState<SubscriptionFormValues>(initial)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [addCatOpen, setAddCatOpen] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [addCatBusy, setAddCatBusy] = useState(false)
  const { wallets, cards, tagOptions, refreshTags } = useFormOptions()
  const duplicates = useSimilarSubscriptions(
    v.title,
    v.website_url,
    v.account_label,
    v.login_username,
    excludeId
  )

  useEffect(() => {
    setV(initial)
  }, [initial])

  const paymentSelectValue =
    v.wallet_method_id.trim() !== ''
      ? `w:${v.wallet_method_id}`
      : v.credit_card_id.trim() !== ''
        ? `c:${v.credit_card_id}`
        : ''

  function onPaymentChange(raw: string) {
    if (!raw) {
      setField('wallet_method_id', '')
      setField('credit_card_id', '')
      return
    }
    if (raw.startsWith('w:')) {
      setField('wallet_method_id', raw.slice(2))
      setField('credit_card_id', '')
      return
    }
    if (raw.startsWith('c:')) {
      setField('credit_card_id', raw.slice(2))
      setField('wallet_method_id', '')
    }
  }

  const cur = (v.currency_code || '').trim().toUpperCase()
  const primary = primaryCurrencyCode.trim().toUpperCase()
  const isPrimary = cur === primary
  const showFxPrimaryCard = cur.length > 0 && !isPrimary
  const currencyOptions = useMemo(() => listCurrenciesSorted(), [])

  const primaryPreview = useMemo(
    () =>
      computePrimaryPreview(
        v.amount_original,
        cur,
        isPrimary,
        primary,
        fx.usdRates,
        fx.overrides,
        t
      ),
    [v.amount_original, cur, isPrimary, primary, fx.usdRates, fx.overrides, t]
  )

  const setField = useCallback(
    <K extends keyof SubscriptionFormValues>(key: K, val: SubscriptionFormValues[K]) => {
      setV((prev) => ({ ...prev, [key]: val }))
    },
    []
  )

  async function handleInlineAddCategory() {
    const name = newCatName.trim()
    if (!name) return
    setAddCatBusy(true)
    setErr(null)
    try {
      const newId = await addCategory(name)
      await onMetaUpdated()
      setField('category_id', String(newId))
      setNewCatName('')
      setAddCatOpen(false)
    } catch (e) {
      setErr(formatUiError(t, e))
    } finally {
      setAddCatBusy(false)
    }
  }

  const isFree = v.billing_model === 'free_account'
  const paidBlocked = blockPaidWithoutMethods && !isFree && paymentMethodCount === 0

  function handlePayMode(mode: 'free' | 'paid') {
    setV((prev) => applyPayMode(prev, mode, primary))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    if (!v.title.trim()) {
      setErr(t('form.required'))
      return
    }
    if (paidBlocked) {
      setErr(t('form.needsPaymentMethodBody'))
      return
    }
    if (isFree) {
      setBusy(true)
      try {
        await ensureTagsExist(parseTags(v.tags))
        await onSubmit(v, { primary: 0, fxFactor: 1, fxAt: null })
        await refreshTags()
      } catch (er) {
        setErr(formatUiError(t, er))
      } finally {
        setBusy(false)
      }
      return
    }
    const amt = parseFloat(v.amount_original.replace(',', '.'))
    if (Number.isNaN(amt)) {
      setErr(t('form.invalidNumber'))
      return
    }
    if (!v.currency_code.trim()) {
      setErr(t('form.currencyRequired'))
      return
    }
    if (v.billing_model === 'recurring') {
      if (!v.interval_unit) {
        setErr(t('form.required'))
        return
      }
      const cnt = parseInt(v.interval_count, 10)
      if (Number.isNaN(cnt) || cnt < 1) {
        setErr(t('form.invalidNumber'))
        return
      }
      if (!v.start_date.trim()) {
        setErr(t('form.recurringStartRequired'))
        return
      }
    }
    if (v.billing_model === 'one_time' && !v.start_date.trim()) {
      setErr(t('form.oneTimePaidDateRequired'))
      return
    }

    let pr: number
    let fxFactor: number
    let fxAt: string | null
    if (isPrimary) {
      pr = amt
      fxFactor = 1
      fxAt = new Date().toISOString()
    } else {
      if (primaryPreview.primary == null || primaryPreview.fxFactor == null) {
        setErr(primaryPreview.error ?? t('fx.fetchError'))
        return
      }
      pr = primaryPreview.primary
      fxFactor = primaryPreview.fxFactor
      // Null means "converted with built-in/estimated rates", not a fresh quote.
      fxAt = fx.hasLiveFxCache ? (fx.fetchedAt ?? null) : null
    }

    setBusy(true)
    try {
      await ensureTagsExist(parseTags(v.tags))
      await onSubmit(v, { primary: pr, fxFactor, fxAt })
      await refreshTags()
    } catch (er) {
      setErr(formatUiError(t, er))
    } finally {
      setBusy(false)
    }
  }

  const primaryMetaLabel = tCurrency(t, primary)

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-xl stack-s20 stack-s24">
      {err ? <p className="alert">{err}</p> : null}

      <PayModeToggle isFree={isFree} onApplyMode={handlePayMode} />

      {!isFree ? (
        <BillingTypeSelect
          value={v.billing_model}
          onChange={(next) => {
            setV((prev) => ({
              ...prev,
              billing_model: next,
              interval_unit: next === 'recurring' ? prev.interval_unit || 'month' : '',
              auto_renew: next === 'recurring'
            }))
          }}
        />
      ) : null}

      {paidBlocked ? <PaidBlockedBanner /> : null}

      <TitleField title={v.title} onChange={(value) => setField('title', value)} />

      <IdentityFields v={v} setField={setField} />

      <NotesField notes={v.notes} onChange={(value) => setField('notes', value)} />

      <CategoryPicker
        categories={categories}
        categoryId={v.category_id}
        onCategoryChange={(value) => setField('category_id', value)}
        addCatOpen={addCatOpen}
        onToggleAdd={() => setAddCatOpen((o) => !o)}
        newCatName={newCatName}
        onNewCatName={setNewCatName}
        addCatBusy={addCatBusy}
        onAddCategory={() => void handleInlineAddCategory()}
      />

      {isFree ? (
        <FreeCreatedAtField
          startDate={v.start_date}
          onChange={(value) => setField('start_date', value)}
        />
      ) : null}

      {!isFree ? (
        <PaymentMethodPicker
          wallets={wallets}
          cards={cards}
          value={paymentSelectValue}
          onChange={onPaymentChange}
        />
      ) : null}

      {!isFree && v.billing_model === 'recurring' ? (
        <RecurrenceFields v={v} setField={setField} />
      ) : null}

      {!isFree ? (
        <AutoRenewToggle
          autoRenew={v.auto_renew}
          onChange={(checked) => setField('auto_renew', checked)}
        />
      ) : null}

      {!isFree ? (
        <AmountCurrencyFields v={v} setField={setField} currencyOptions={currencyOptions} />
      ) : null}

      {!isFree && showFxPrimaryCard ? (
        <FxPrimaryCard
          primary={primary}
          primaryMetaLabel={primaryMetaLabel}
          primaryPreview={primaryPreview}
          locale={locale}
          fx={fx}
          onFetchFx={onFetchFx}
        />
      ) : null}

      {!isFree ? <LifecycleDates v={v} setField={setField} /> : null}

      {duplicates.length > 0 ? <DuplicatesNotice duplicates={duplicates} /> : null}

      <TagsField tags={v.tags} available={tagOptions} onChange={(tags) => setField('tags', tags)} />

      {!isFree ? <TrialRenewalFields v={v} setField={setField} /> : null}

      <div className="row gap-s12 bordered-t bordered pt-s24 row-wrap">
        <button type="submit" disabled={busy || paidBlocked} className="btn btn-primary min-w-s128">
          {submitLabel ?? t('common.save')}
        </button>
        <button type="button" onClick={onCancel} className="btn btn-secondary">
          {t('common.cancel')}
        </button>
      </div>
    </form>
  )
}

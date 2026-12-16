import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updateCreditCard } from '../../db/repo'
import { deleteCardUndoably } from '../../lib/undoActions'
import type { CreditCard } from '../../types'
import { cardExpiryProgress, DUE_TONE_BAR, DUE_TONE_TRACK } from '../../lib/dueProgress'
import { tCardBrand } from '../../lib/i18nLabels'
import { ConfirmDialog } from '../ConfirmDialog'
import { CardFormFields } from './MethodFormFields'

export function CardRow({ c, onChanged }: { c: CreditCard; onChanged: () => void }) {
  const { t } = useTranslation()
  const [edit, setEdit] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [brand, setBrand] = useState(c.brand)
  const [last4, setLast4] = useState(c.last4)
  const [description, setDescription] = useState(c.description ?? '')
  const [expM, setExpM] = useState(String(c.exp_month))
  const [expY, setExpY] = useState(String(c.exp_year))

  useEffect(() => {
    setBrand(c.brand)
    setLast4(c.last4)
    setDescription(c.description ?? '')
    setExpM(String(c.exp_month))
    setExpY(String(c.exp_year))
  }, [c])

  const xp = cardExpiryProgress(c.exp_month, c.exp_year)
  const tone =
    xp.monthsLeft < 0 ? 'overdue' : xp.urgent ? 'urgent' : xp.ratio > 0.75 ? 'warn' : 'safe'

  async function save() {
    const d = last4.replace(/\D/g, '').slice(0, 4)
    if (d.length !== 4) return
    const m = parseInt(expM, 10)
    const y = parseInt(expY, 10)
    await updateCreditCard(c.id, {
      brand,
      last4: d,
      exp_month: m,
      exp_year: y,
      description: description.trim() || null
    })
    setEdit(false)
    onChanged()
  }

  async function del() {
    await deleteCardUndoably(c.id, c.brand)
    setDeleteConfirmOpen(false)
    onChanged()
  }

  const label = tCardBrand(t, c.brand)

  if (edit) {
    return (
      <li className="card stack-s16">
        <p className="fw-600">{t('payment.editCardTitle')}</p>
        <CardFormFields
          variant="edit"
          brand={brand}
          setBrand={setBrand}
          description={description}
          setDescription={setDescription}
          last4={last4}
          setLast4={setLast4}
          expM={expM}
          setExpM={setExpM}
          expY={expY}
          setExpY={setExpY}
        />
        <div className="row gap-s8">
          <button type="button" className="btn btn-primary fs-14" onClick={() => void save()}>
            {t('common.save')}
          </button>
          <button type="button" className="btn btn-secondary fs-14" onClick={() => setEdit(false)}>
            {t('common.cancel')}
          </button>
        </div>
      </li>
    )
  }

  return (
    <>
      <ConfirmDialog
        open={deleteConfirmOpen}
        title={t('confirmDialog.deleteTitle')}
        message={t('payment.confirmDeleteCard')}
        variant="danger"
        confirmLabel={t('common.delete')}
        onConfirm={() => del()}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
      <li className="stack-s8 px-s12 py-s10">
        <div className="row gap-s8 row-start row-between">
          <div>
            <p className="fw-600">
              {label} ·••• {c.last4}
            </p>
            {(c.description ?? '').trim() ? (
              <p className="fs-14">{(c.description ?? '').trim()}</p>
            ) : null}
            <p className="fs-14 muted">
              {t('payment.expiresShort', { m: c.exp_month, y: c.exp_year })}
            </p>
            <p className="fs-12 muted">
              {xp.monthsLeft < 0
                ? t('payment.cardExpired')
                : t('payment.monthsUntilExpiry', { count: xp.monthsLeft })}
            </p>
          </div>
          <div className="row gap-s8">
            <button type="button" className="btn btn-secondary fs-14" onClick={() => setEdit(true)}>
              {t('common.edit')}
            </button>
            <button
              type="button"
              className="btn btn-danger fs-14"
              onClick={() => setDeleteConfirmOpen(true)}
            >
              {t('common.delete')}
            </button>
          </div>
        </div>
        <div
          className={`overflow-hidden r-full ${DUE_TONE_TRACK[tone]} h-s8 sh-inner`}
          title={t('payment.expiryBarHint')}
        >
          <div
            className={`${DUE_TONE_BAR[tone]} h-s8 r-full transition-width`}
            style={{ width: `${Math.min(100, Math.round(xp.ratio * 100))}%` }}
          />
        </div>
      </li>
    </>
  )
}

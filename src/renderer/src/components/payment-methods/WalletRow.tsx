import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updateWalletMethod } from '../../db/repo'
import { deleteWalletUndoably } from '../../lib/undoActions'
import type { CreditCard, WalletMethod } from '../../types'
import { creditCardPrimaryLine } from '../../lib/creditCardDisplay'
import { tCardBrand, tPaymentService } from '../../lib/i18nLabels'
import { ConfirmDialog } from '../ConfirmDialog'
import { WalletFormFields } from './MethodFormFields'

export function WalletRow({
  w,
  cards,
  onChanged
}: {
  w: WalletMethod
  cards: CreditCard[]
  onChanged: () => void
}) {
  const { t } = useTranslation()
  const [edit, setEdit] = useState(false)
  const [service, setService] = useState(w.service_code)
  const [account, setAccount] = useState(w.account_text)
  const [linkCard, setLinkCard] = useState(w.linked_card_id != null ? String(w.linked_card_id) : '')
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  useEffect(() => {
    setService(w.service_code)
    setAccount(w.account_text)
    setLinkCard(w.linked_card_id != null ? String(w.linked_card_id) : '')
  }, [w])

  async function save() {
    await updateWalletMethod(w.id, {
      service_code: service,
      account_text: account,
      linked_card_id: linkCard ? parseInt(linkCard, 10) : null
    })
    setEdit(false)
    onChanged()
  }

  async function del() {
    await deleteWalletUndoably(w.id, w.account_text)
    setDeleteConfirmOpen(false)
    onChanged()
  }

  const svc = tPaymentService(t, w.service_code)

  if (edit) {
    return (
      <li className="card stack-s16">
        <p className="fw-600">{t('payment.editWalletTitle')}</p>
        <WalletFormFields
          service={service}
          setService={setService}
          account={account}
          setAccount={setAccount}
          linkCard={linkCard}
          setLinkCard={setLinkCard}
          cards={cards}
          linkLabelKey="payment.savedCardPickerLabel"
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
        message={t('payment.confirmDeleteWallet')}
        variant="danger"
        confirmLabel={t('common.delete')}
        onConfirm={() => del()}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
      <li className="row gap-s8 px-s12 py-s10 row-between">
        <div>
          <p className="fw-600">{svc}</p>
          <p className="fs-14">{w.account_text}</p>
          {w.linked_card_id ? (
            <p className="fs-12 muted">
              {t('payment.linkedCard')}:{' '}
              {(() => {
                const lc = cards.find((c) => c.id === w.linked_card_id)
                return lc ? creditCardPrimaryLine(lc, tCardBrand(t, lc.brand)) : '—'
              })()}
            </p>
          ) : null}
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
      </li>
    </>
  )
}

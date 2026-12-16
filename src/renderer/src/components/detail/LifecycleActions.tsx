import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '../ConfirmDialog'

/** The three confirmation dialogs, kept at the top of the page so DOM order is unchanged. */
export function LifecycleConfirmDialogs({
  cancelAccountOpen,
  stopPaymentOpen,
  deleteOpen,
  onCancelAccount,
  onStopPayment,
  onDelete,
  onDismissCancelAccount,
  onDismissStopPayment,
  onDismissDelete
}: {
  cancelAccountOpen: boolean
  stopPaymentOpen: boolean
  deleteOpen: boolean
  onCancelAccount: () => void | Promise<void>
  onStopPayment: () => void | Promise<void>
  onDelete: () => void | Promise<void>
  onDismissCancelAccount: () => void
  onDismissStopPayment: () => void
  onDismissDelete: () => void
}) {
  const { t } = useTranslation()
  return (
    <>
      <ConfirmDialog
        open={cancelAccountOpen}
        title={t('detail.accountDeletedTitle')}
        message={t('detail.accountDeletedConfirm')}
        confirmLabel={t('detail.accountDeletedConfirmBtn')}
        onConfirm={onCancelAccount}
        onCancel={onDismissCancelAccount}
      />
      <ConfirmDialog
        open={stopPaymentOpen}
        title={t('detail.stopPayTitle')}
        message={t('detail.stopPayConfirm')}
        confirmLabel={t('detail.stopPayConfirmBtn')}
        onConfirm={onStopPayment}
        onCancel={onDismissStopPayment}
      />
      <ConfirmDialog
        open={deleteOpen}
        title={t('confirmDialog.deleteTitle')}
        message={t('detail.confirmDeleteSub')}
        variant="danger"
        confirmLabel={t('common.delete')}
        onConfirm={onDelete}
        onCancel={onDismissDelete}
      />
    </>
  )
}

export function LifecycleActions({
  subId,
  cancelled,
  paused,
  paid,
  free,
  onReactivate,
  onStopPayment,
  onMarkCancelled,
  onPause,
  onResume,
  onDelete
}: {
  subId: number
  cancelled: boolean
  paid: boolean
  free: boolean
  onReactivate: () => void
  onStopPayment: () => void
  onMarkCancelled: () => void
  onPause: () => void
  onResume: () => void
  paused: boolean
  onDelete: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="row row-wrap gap-s8">
      <Link to={`/sub/${subId}/edit`} className="btn btn-secondary fs-14">
        {t('common.edit')}
      </Link>
      {cancelled ? (
        <button type="button" className="btn btn-primary fs-14" onClick={() => void onReactivate()}>
          {t('detail.reactivate')}
        </button>
      ) : (
        <>
          {paid ? (
            <button type="button" className="btn btn-secondary fs-14" onClick={onStopPayment}>
              {t('detail.stopPayBtn')}
            </button>
          ) : null}
          {free ? (
            <Link to={`/sub/${subId}/edit`} className="btn btn-primary fs-14">
              {t('detail.addPaidBtn')}
            </Link>
          ) : null}
          <button
            type="button"
            className="btn btn-secondary fs-14"
            onClick={paused ? onResume : onPause}
          >
            {paused ? t('detail.resumeAccount') : t('detail.pauseAccount')}
          </button>
          <button type="button" className="btn btn-secondary fs-14" onClick={onMarkCancelled}>
            {t('detail.markAccountDeleted')}
          </button>
        </>
      )}
      <button type="button" className="btn btn-danger fs-14" onClick={onDelete}>
        {t('common.delete')}
      </button>
    </div>
  )
}

import type { TFunction } from 'i18next'
import { formatUiError } from '../../lib/uiErrors'

/** Surface a failed "Mark paid" as a desktop notification, never as a silent no-op. */
export async function notifyMarkPaidError(t: TFunction, err: unknown): Promise<void> {
  const detail = formatUiError(t, err)
  try {
    await window.api.showNotification({
      title: t('home.markPaidErrorTitle'),
      body: `${t('home.markPaidErrorBody')} ${detail}`
    })
  } catch {
    /* ignore notification failures */
  }
}

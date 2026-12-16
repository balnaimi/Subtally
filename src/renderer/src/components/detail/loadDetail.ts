import {
  getPrimaryCurrencyCode,
  getSubscription,
  listPayments,
  loadSubscriptionAuditLog
} from '../../db/repo'

/** Every record the detail page loads for one subscription id, in parallel. */
export async function loadDetailData(sid: number) {
  return Promise.all([
    getSubscription(sid),
    listPayments(sid),
    getPrimaryCurrencyCode(),
    loadSubscriptionAuditLog(sid)
  ])
}

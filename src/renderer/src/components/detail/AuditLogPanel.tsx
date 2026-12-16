import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '../ConfirmDialog'
import { formatUiError } from '../../lib/uiErrors'
import { REVERTIBLE_AUDIT_FIELDS, revertSubscriptionAuditField } from '../../db/repo'
import type { SubscriptionAuditEntry } from '../../types'

/**
 * The account's change history, with the option to put one value back.
 *
 * The trail already stores both sides of every edit, so restoring a value needs
 * no new data. The restore is itself recorded, so reverting is not a hole in the
 * history — it shows up as another change.
 */
export function AuditLogPanel({
  auditLog,
  onReverted
}: {
  auditLog: SubscriptionAuditEntry[]
  /** Called after a successful restore so the page can reload. */
  onReverted?: () => void
}) {
  const { t } = useTranslation()
  const [pending, setPending] = useState<SubscriptionAuditEntry | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const fieldLabel = (name: string): string =>
    t(`detail.auditField.${name}`, { defaultValue: name })

  const canRevert = (entry: SubscriptionAuditEntry): boolean =>
    (REVERTIBLE_AUDIT_FIELDS as readonly string[]).includes(entry.field_name) &&
    entry.old_value !== null

  async function restore(entry: SubscriptionAuditEntry) {
    setError(null)
    try {
      await revertSubscriptionAuditField(entry.subscription_id, entry.field_name, entry.old_value)
      setMsg(t('detail.auditReverted'))
      onReverted?.()
    } catch (e) {
      setError(formatUiError(t, e))
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="card stack-s12">
      <h3 className="fs-16 fw-600">{t('detail.auditTitle')}</h3>

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      {msg ? <p className="callout-muted">{msg}</p> : null}

      <ul className="stack-s8 fs-14">
        {auditLog.map((e) => (
          <li key={e.id} className="bordered-b bordered pb-s8 last-no-border">
            <span className="fw-500">{fieldLabel(e.field_name)}</span>
            {' — '}
            <span dir="ltr">
              {e.old_value ?? '\u2014'} \u2192 {e.new_value ?? '\u2014'}
            </span>
            <span className="mt-s2 block fs-12 muted">{e.changed_at.slice(0, 19)}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm mt-s4"
              disabled={!canRevert(e)}
              title={canRevert(e) ? undefined : t('detail.auditRevertUnsupported')}
              onClick={() => setPending(e)}
            >
              {t('detail.auditRevert')}
            </button>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={pending !== null}
        title={t('detail.auditRevert')}
        message={t('detail.auditRevertConfirm', {
          field: pending ? fieldLabel(pending.field_name) : '',
          value: pending?.old_value ?? ''
        })}
        confirmLabel={t('detail.auditRevert')}
        onCancel={() => setPending(null)}
        onConfirm={() => (pending ? restore(pending) : undefined)}
      />
    </div>
  )
}

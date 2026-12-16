import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatUiError } from '../../lib/uiErrors'

/**
 * Writes a support file with the environment and the database's own health
 * checks. Useful for a bug report, and safe to share: row counts and versions,
 * never titles, amounts or logins.
 */
export function DiagnosticsSection() {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  async function run() {
    setMsg(null)
    setBusy(true)
    try {
      const r = await window.api.exportDiagnostics()
      if (r.ok) setMsg(`${t('settings.diagnosticsOk')}: ${r.path}`)
      else if (r.canceled) setMsg(t('backup.canceled'))
      else setMsg(`${t('backup.error')} — ${formatUiError(t, r.error)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('settings.diagnosticsTitle')}</h3>
      <p className="fs-14 leading-relaxed muted">{t('settings.diagnosticsHint')}</p>
      <div>
        <button
          type="button"
          className="btn btn-secondary min-h-s40 fs-14"
          disabled={busy}
          onClick={() => void run()}
        >
          {busy ? t('common.loading') : t('settings.diagnosticsButton')}
        </button>
      </div>
      {msg ? <p className="callout-muted">{msg}</p> : null}
    </section>
  )
}

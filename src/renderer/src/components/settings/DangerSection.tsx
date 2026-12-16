import { useTranslation } from 'react-i18next'
import { formatUiError } from '../../lib/uiErrors'

export type DangerStep = 0 | 1

export type DangerSectionProps = {
  dangerStep: DangerStep
  setDangerStep: (step: DangerStep) => void
  dangerCode: string
  setDangerCode: (code: string) => void
  dangerTyped: string
  setDangerTyped: (typed: string) => void
  dangerBusy: boolean
  setDangerBusy: (busy: boolean) => void
  dangerMsg: string | null
  setDangerMsg: (message: string | null) => void
}

export function DangerSection({
  dangerStep,
  setDangerStep,
  dangerCode,
  setDangerCode,
  dangerTyped,
  setDangerTyped,
  dangerBusy,
  setDangerBusy,
  dangerMsg,
  setDangerMsg
}: DangerSectionProps) {
  const { t } = useTranslation()

  function revealDangerCode() {
    setDangerMsg(null)
    const arr = new Uint32Array(1)
    crypto.getRandomValues(arr)
    const code = String(100000 + (Number(arr[0]) % 900000))
    setDangerCode(code)
    setDangerTyped('')
    setDangerStep(1)
  }

  async function executeDangerReset() {
    setDangerMsg(null)
    if (dangerTyped.trim() !== dangerCode) {
      setDangerMsg(t('settings.dangerResetCodeMismatch'))
      return
    }
    setDangerBusy(true)
    try {
      const r = await window.api.resetLocalDatabase()
      if (r.ok) {
        try {
          sessionStorage.clear()
        } catch {
          /* ignore */
        }
        setDangerMsg(t('settings.dangerResetDone'))
        cancelDangerReset()
        // The main process reloaded the renderer; make sure this window reflects
        // the empty database even if the reload did not happen.
        window.location.reload()
      } else {
        setDangerMsg(`${t('settings.dangerResetFailed')} — ${formatUiError(t, r.error)}`)
      }
    } finally {
      setDangerBusy(false)
    }
  }

  function cancelDangerReset() {
    setDangerStep(0)
    setDangerCode('')
    setDangerTyped('')
    setDangerMsg(null)
  }

  return (
    <section className="section-danger">
      <h3>{t('settings.dangerZoneTitle')}</h3>
      <p>{t('settings.dangerResetIntro')}</p>
      <p>{t('settings.dangerResetExportHint')}</p>

      {dangerStep === 0 ? (
        <div className="stack-s12 bordered-t bordered pt-s16">
          <p className="fs-14">{t('settings.dangerResetStep1Prompt')}</p>
          <button type="button" className="btn btn-danger" onClick={revealDangerCode}>
            {t('settings.dangerResetShowCode')}
          </button>
        </div>
      ) : (
        <div className="stack-s16 bordered-t bordered pt-s16">
          <p className="fs-14 fw-500">{t('settings.dangerResetChallenge')}</p>
          <p dir="ltr" className="danger-code-box">
            {dangerCode}
          </p>
          <div>
            <label className="label" htmlFor="field-dangerresetinputlabel">
              {t('settings.dangerResetInputLabel')}
            </label>
            <input
              id="field-dangerresetinputlabel"
              className="input mono"
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              value={dangerTyped}
              onChange={(e) => setDangerTyped(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </div>
          <div className="row row-wrap gap-s12">
            <button
              type="button"
              className="btn btn-danger"
              disabled={dangerBusy}
              onClick={() => void executeDangerReset()}
            >
              {t('settings.dangerResetExecute')}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={dangerBusy}
              onClick={cancelDangerReset}
            >
              {t('settings.dangerResetCancel')}
            </button>
          </div>
        </div>
      )}

      {dangerMsg ? <p className="callout-warning fs-14">{dangerMsg}</p> : null}
    </section>
  )
}

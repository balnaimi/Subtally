import { useTranslation } from 'react-i18next'
import { setSetting } from '../../db/repo'
import { formatUiError } from '../../lib/uiErrors'
import type { FxState } from '../../lib/fxState'

const OVERRIDES_KEY = 'fx_overrides_json'

export type FxSectionProps = {
  overridesText: string
  setOverridesText: (value: string) => void
  overridesErr: string | null
  setOverridesErr: (value: string | null) => void
  fxAt: string | null
  fxMsg: string | null
  setFxMsg: (value: string | null) => void
  fxErrDetail: string | null
  setFxErrDetail: (value: string | null) => void
  fxBusy: boolean
  setFxBusy: (busy: boolean) => void
  syncFxAt: () => Promise<void>
  hydrate: () => Promise<void>
  refresh: () => Promise<void>
  fx: FxState
}

export function FxSection({
  overridesText,
  setOverridesText,
  overridesErr,
  setOverridesErr,
  fxAt,
  fxMsg,
  setFxMsg,
  fxErrDetail,
  setFxErrDetail,
  fxBusy,
  setFxBusy,
  syncFxAt,
  hydrate,
  refresh,
  fx
}: FxSectionProps) {
  const { t } = useTranslation()

  function parseOverridesJson(raw: string): Record<string, number> | null {
    const trimmed = raw.trim() || '{}'
    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      return null
    }
    if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    for (const v of Object.values(parsed as Record<string, unknown>)) {
      if (typeof v !== 'number' || !Number.isFinite(v)) return null
    }
    return parsed as Record<string, number>
  }

  async function saveOverrides() {
    const parsed = parseOverridesJson(overridesText)
    if (!parsed) {
      setOverridesErr(t('settings.fxOverridesInvalid'))
      return
    }
    setOverridesErr(null)
    await setSetting(OVERRIDES_KEY, JSON.stringify(parsed))
    void hydrate()
  }

  async function handleRefreshFx() {
    setFxMsg(null)
    setFxErrDetail(null)
    setFxBusy(true)
    try {
      await refresh()
      await syncFxAt()
      setFxMsg(t('fx.updated'))
    } catch (e) {
      setFxErrDetail(formatUiError(t, e))
      setFxMsg(t('fx.fetchError'))
    } finally {
      setFxBusy(false)
    }
  }

  return (
    <>
      <section className="card stack-s16">
        <h3 className="fs-16 fw-600">{t('settings.fxSection')}</h3>
        <p className="fs-14 leading-relaxed muted">{t('settings.fxExplain')}</p>
        <ul className="list-disc stack-s4 fs-14 muted">
          <li>{t('settings.fxStepLive')}</li>
          <li>{t('settings.fxStepBuiltin')}</li>
          <li>{t('settings.fxStepOverrides')}</li>
        </ul>
        <p className="fs-14 muted">
          {t('settings.fxCache')}: <span className="mono">{fxAt ?? '—'}</span>
        </p>
        {!fx.hasLiveFxCache ? <p className="muted fs-12">{t('fx.noLiveCacheYet')}</p> : null}
        <button
          type="button"
          className="btn btn-primary"
          disabled={fxBusy}
          onClick={() => void handleRefreshFx()}
        >
          {t('settings.refreshFxButton')}
        </button>
        {fxMsg ? <p className="tone-success fs-14">{fxMsg}</p> : null}
        {fxErrDetail ? (
          <p className="code-error">
            {t('settings.fxErrorDetail')}: {fxErrDetail}
          </p>
        ) : null}
      </section>

      <section className="stack-s16">
        <h3 className="fs-16 fw-600">{t('settings.fxOverrides')}</h3>
        <p className="muted mb-s8 fs-12">{t('settings.fxOverridesHint')}</p>
        <textarea
          className="textarea mono fs-14 leading-relaxed"
          value={overridesText}
          onChange={(e) => {
            setOverridesText(e.target.value)
            if (overridesErr) setOverridesErr(null)
          }}
        />
        {overridesErr ? <p className="alert fs-14">{overridesErr}</p> : null}
        <button type="button" className="btn btn-primary" onClick={() => void saveOverrides()}>
          {t('settings.saveSettings')}
        </button>
      </section>
    </>
  )
}

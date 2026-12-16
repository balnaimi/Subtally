import { useTranslation } from 'react-i18next'

export type PinPanel = null | 'set' | 'changeCurrent' | 'changeNew' | 'removeCurrent'

export type PinPanelsProps = {
  pinPanel: PinPanel
  pinBusy: boolean
  pinCurrent: string
  setPinCurrent: (value: string) => void
  pin1: string
  setPin1: (value: string) => void
  pin2: string
  setPin2: (value: string) => void
  resetPinWorkflow: () => void
  setPinFeedback: (feedback: string | null) => void
  saveNewPinPair: () => Promise<void>
  verifyCurrentPinThenAdvance: () => Promise<void>
  verifyCurrentPinForRemoval: () => Promise<void>
}

/** The four PIN workflow panels (set / change / remove), rendered by `PinSection`. */
export function PinPanels({
  pinPanel,
  pinBusy,
  pinCurrent,
  setPinCurrent,
  pin1,
  setPin1,
  pin2,
  setPin2,
  resetPinWorkflow,
  setPinFeedback,
  saveNewPinPair,
  verifyCurrentPinThenAdvance,
  verifyCurrentPinForRemoval
}: PinPanelsProps) {
  const { t } = useTranslation()

  return (
    <>
      {pinPanel === 'set' ? (
        <div className="nested-panel stack">
          <p className="fs-14 fw-500">{t('settings.pinSetTitle')}</p>
          <div className="grid gap-s12 grid-cols-2">
            <div>
              <label className="label" htmlFor="field-pinonce">
                {t('settings.pinOnce')}
              </label>
              <input
                id="field-pinonce"
                type="password"
                className="input"
                inputMode="numeric"
                autoComplete="new-password"
                value={pin1}
                onChange={(e) => setPin1(e.target.value.replace(/\D/g, '').slice(0, 12))}
              />
            </div>
            <div>
              <label className="label" htmlFor="field-pintwice">
                {t('settings.pinTwice')}
              </label>
              <input
                id="field-pintwice"
                type="password"
                className="input"
                inputMode="numeric"
                autoComplete="new-password"
                value={pin2}
                onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, 12))}
              />
            </div>
          </div>
          <div className="row row-wrap gap-s12">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={pinBusy}
              onClick={resetPinWorkflow}
            >
              {t('settings.pinBtnCancel')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={pinBusy}
              onClick={() => void saveNewPinPair()}
            >
              {t('settings.pinBtnSave')}
            </button>
          </div>
        </div>
      ) : null}

      {pinPanel === 'changeCurrent' ? (
        <div className="nested-panel stack">
          <p className="fs-14 fw-500">{t('settings.pinChangeStepCurrent')}</p>
          <div>
            <label className="label" htmlFor="field-pincurrentlabel">
              {t('settings.pinCurrentLabel')}
            </label>
            <input
              id="field-pincurrentlabel"
              type="password"
              className="input max-w-xs"
              inputMode="numeric"
              autoComplete="current-password"
              value={pinCurrent}
              onChange={(e) => setPinCurrent(e.target.value.replace(/\D/g, '').slice(0, 12))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void verifyCurrentPinThenAdvance()
              }}
            />
          </div>
          <div className="row row-wrap gap-s12">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={pinBusy}
              onClick={resetPinWorkflow}
            >
              {t('settings.pinBtnCancel')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={pinBusy}
              onClick={() => void verifyCurrentPinThenAdvance()}
            >
              {t('settings.pinBtnContinue')}
            </button>
          </div>
        </div>
      ) : null}

      {pinPanel === 'removeCurrent' ? (
        <div className="nested-panel stack">
          <p className="fs-14 fw-500">{t('settings.pinRemoveStepCurrent')}</p>
          <div>
            <label className="label" htmlFor="pin-remove-current">
              {t('settings.pinCurrentLabel')}
            </label>
            <input
              id="pin-remove-current"
              type="password"
              className="input max-w-xs"
              inputMode="numeric"
              autoComplete="current-password"
              value={pinCurrent}
              onChange={(e) => setPinCurrent(e.target.value.replace(/\D/g, '').slice(0, 12))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void verifyCurrentPinForRemoval()
              }}
            />
          </div>
          <div className="row row-wrap gap-s12">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={pinBusy}
              onClick={resetPinWorkflow}
            >
              {t('settings.pinBtnCancel')}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={pinBusy}
              onClick={() => void verifyCurrentPinForRemoval()}
            >
              {t('settings.pinBtnContinue')}
            </button>
          </div>
        </div>
      ) : null}

      {pinPanel === 'changeNew' ? (
        <div className="nested-panel stack">
          <p className="fs-14 fw-500">{t('settings.pinChangeStepNew')}</p>
          <div className="grid gap-s12 grid-cols-2">
            <div>
              <label className="label" htmlFor="field-pinoncenew">
                {t('settings.pinOnceNew')}
              </label>
              <input
                id="field-pinoncenew"
                type="password"
                className="input"
                inputMode="numeric"
                autoComplete="new-password"
                value={pin1}
                onChange={(e) => setPin1(e.target.value.replace(/\D/g, '').slice(0, 12))}
              />
            </div>
            <div>
              <label className="label" htmlFor="field-pintwicenew">
                {t('settings.pinTwiceNew')}
              </label>
              <input
                id="field-pintwicenew"
                type="password"
                className="input"
                inputMode="numeric"
                autoComplete="new-password"
                value={pin2}
                onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, 12))}
              />
            </div>
          </div>
          <div className="row row-wrap gap-s12">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={pinBusy}
              onClick={() => {
                resetPinWorkflow()
                setPinFeedback(null)
              }}
            >
              {t('settings.pinBtnCancel')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={pinBusy}
              onClick={() => void saveNewPinPair()}
            >
              {t('settings.pinBtnSaveNew')}
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}

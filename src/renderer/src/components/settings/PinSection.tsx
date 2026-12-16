import { useTranslation } from 'react-i18next'
import { PIN_ENABLED_KEY, setSetting } from '../../db/repo'
import type { RefObject } from 'react'
import { PinPanels, type PinPanel } from './PinPanels'

export type { PinPanel }

export type PinSectionProps = {
  pinEnabled: boolean
  setPinEnabled: (enabled: boolean) => void
  pinHasStored: boolean
  pinFeedback: string | null
  setPinFeedback: (feedback: string | null) => void
  pinBusy: boolean
  setPinBusy: (busy: boolean) => void
  pinPanel: PinPanel
  setPinPanel: (panel: PinPanel) => void
  pinCurrent: string
  setPinCurrent: (value: string) => void
  pin1: string
  setPin1: (value: string) => void
  pin2: string
  setPin2: (value: string) => void
  /** Holds the current PIN between the verify step and the change/remove step. */
  pinVerifiedRef: RefObject<string>
  setPinRemoveConfirmOpen: (open: boolean) => void
  resetPinWorkflow: () => void
  syncPinStateFromDb: () => Promise<void>
}

export function PinSection({
  pinEnabled,
  setPinEnabled,
  pinHasStored,
  pinFeedback,
  setPinFeedback,
  pinBusy,
  setPinBusy,
  pinPanel,
  setPinPanel,
  pinCurrent,
  setPinCurrent,
  pin1,
  setPin1,
  pin2,
  setPin2,
  pinVerifiedRef,
  setPinRemoveConfirmOpen,
  resetPinWorkflow,
  syncPinStateFromDb
}: PinSectionProps) {
  const { t } = useTranslation()

  async function saveNewPinPair() {
    setPinFeedback(null)
    const current = pinVerifiedRef.current
    if (pin1.length < 4) {
      setPinFeedback(t('pin.tooShort'))
      return
    }
    if (pin1 !== pin2) {
      setPinFeedback(t('pin.mismatch'))
      return
    }
    setPinBusy(true)
    try {
      // The main process requires the current PIN, so pass the value that was
      // actually verified instead of the (cleared) input state.
      const r = await window.api.setPin(pin1, current)
      if (!r.ok) {
        setPinFeedback(r.error === 'wrong_pin' ? t('settings.pinWrongCurrent') : t('pin.setFailed'))
        if (r.error === 'wrong_pin') pinVerifiedRef.current = ''
        return
      }
      await setSetting(PIN_ENABLED_KEY, '1')
      const isChange = pinPanel === 'changeNew'
      setPinFeedback(isChange ? t('pin.changedOk') : t('pin.enabledOk'))
      resetPinWorkflow()
      await syncPinStateFromDb()
    } finally {
      setPinBusy(false)
    }
  }

  async function verifyCurrentPinThenAdvance() {
    setPinFeedback(null)
    if (pinCurrent.length < 4) {
      setPinFeedback(t('pin.tooShort'))
      return
    }
    setPinBusy(true)
    try {
      const ok = await window.api.verifyPin(pinCurrent)
      if (!ok) {
        setPinFeedback(t('settings.pinWrongCurrent'))
        return
      }
      pinVerifiedRef.current = pinCurrent
      setPinCurrent('')
      setPin1('')
      setPin2('')
      setPinFeedback(null)
      setPinPanel('changeNew')
    } finally {
      setPinBusy(false)
    }
  }

  async function pausePinLock() {
    setPinBusy(true)
    try {
      await setSetting(PIN_ENABLED_KEY, '0')
      setPinEnabled(false)
      setPinFeedback(t('settings.pinLockPausedOk'))
      await syncPinStateFromDb()
    } finally {
      setPinBusy(false)
    }
  }

  async function resumePinLock() {
    if (!pinHasStored) return
    setPinBusy(true)
    try {
      await setSetting(PIN_ENABLED_KEY, '1')
      setPinEnabled(true)
      setPinFeedback(t('settings.pinLockResumedOk'))
      await syncPinStateFromDb()
    } finally {
      setPinBusy(false)
    }
  }

  /** Removal must be authorised: verify the current PIN before offering to remove. */
  async function verifyCurrentPinForRemoval() {
    setPinFeedback(null)
    if (pinCurrent.length < 4) {
      setPinFeedback(t('pin.tooShort'))
      return
    }
    setPinBusy(true)
    try {
      const ok = await window.api.verifyPin(pinCurrent)
      if (!ok) {
        setPinFeedback(t('settings.pinWrongCurrent'))
        return
      }
      pinVerifiedRef.current = pinCurrent
      setPinCurrent('')
      setPinPanel(null)
      setPinRemoveConfirmOpen(true)
    } finally {
      setPinBusy(false)
    }
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('settings.pinSection')}</h3>
      <p className="fs-14 leading-relaxed muted">{t('settings.pinHintShort')}</p>

      <div className="row row-wrap gap-s12">
        <span className={pinEnabled && pinHasStored ? 'status-on' : 'status-off'}>
          {pinEnabled && pinHasStored ? t('settings.pinBadgeOn') : t('settings.pinBadgeOff')}
        </span>
        {pinHasStored && !pinEnabled ? (
          <span className="muted fs-12 leading-relaxed">{t('settings.pinStoredPausedHint')}</span>
        ) : null}
      </div>

      {pinFeedback ? <p className="callout-muted">{pinFeedback}</p> : null}

      <div className="row row-wrap gap-s12">
        {pinHasStored ? (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pinBusy || Boolean(pinPanel)}
            onClick={() => {
              setPinFeedback(null)
              resetPinWorkflow()
              setPinPanel('changeCurrent')
            }}
          >
            {t('settings.pinBtnChange')}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            disabled={pinBusy || Boolean(pinPanel)}
            onClick={() => {
              setPinFeedback(null)
              resetPinWorkflow()
              setPinPanel('set')
            }}
          >
            {t('settings.pinBtnSet')}
          </button>
        )}

        {pinHasStored && pinEnabled ? (
          <button
            type="button"
            className="btn btn-ghost fs-14"
            disabled={pinBusy || Boolean(pinPanel)}
            onClick={() => void pausePinLock()}
          >
            {t('settings.pinLockPause')}
          </button>
        ) : null}
        {pinHasStored && !pinEnabled ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={pinBusy || Boolean(pinPanel)}
            onClick={() => void resumePinLock()}
          >
            {t('settings.pinLockResume')}
          </button>
        ) : null}
      </div>

      {pinHasStored ? (
        <div className="callout-danger">
          <p className="fs-14 fw-600">{t('settings.pinRemoveBoxTitle')}</p>
          <p className="fs-12 leading-relaxed opacity-90">{t('settings.pinRemoveBoxHint')}</p>
          <button
            type="button"
            className="btn btn-danger full w-auto"
            disabled={pinBusy || Boolean(pinPanel)}
            onClick={() => {
              setPinFeedback(null)
              setPinCurrent('')
              setPinPanel('removeCurrent')
            }}
          >
            {t('settings.pinRemoveStored')}
          </button>
        </div>
      ) : null}

      <PinPanels
        pinPanel={pinPanel}
        pinBusy={pinBusy}
        pinCurrent={pinCurrent}
        setPinCurrent={setPinCurrent}
        pin1={pin1}
        setPin1={setPin1}
        pin2={pin2}
        setPin2={setPin2}
        resetPinWorkflow={resetPinWorkflow}
        setPinFeedback={setPinFeedback}
        saveNewPinPair={saveNewPinPair}
        verifyCurrentPinThenAdvance={verifyCurrentPinThenAdvance}
        verifyCurrentPinForRemoval={verifyCurrentPinForRemoval}
      />
    </section>
  )
}

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFocusTrap } from '../hooks/useFocusTrap'
import {
  getSetting,
  PIN_AUTO_LOCK_MINUTES_KEY,
  PIN_ENABLED_KEY
} from '../db/repo'
import {
  consumeSkipNextPinLock,
  PIN_SETTINGS_CHANGED_EVENT
} from '../lib/pinSession'
import { normalizePinAutoLockMinutes } from '../../../shared/pinAutoLock'
import { LoadingScreen } from './LoadingScreen'
import { SUBTALLY_MARK_SRC } from '../lib/publicAssets'

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const

export function PinGate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const [phase, setPhase] = useState<'check' | 'open' | 'locked'>('check')
  const [overlayLocked, setOverlayLocked] = useState(false)
  const [autoLockMinutes, setAutoLockMinutes] = useState(0)
  const trapRef = useFocusTrap<HTMLDivElement>(phase === 'locked' || overlayLocked)
  const [pin, setPin] = useState('')
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const enabled = await getSetting(PIN_ENABLED_KEY)
      if (cancelled) return
      if (enabled !== '1') {
        setPhase('open')
        return
      }
      if (consumeSkipNextPinLock()) {
        setPhase('open')
        return
      }
      const st = await window.api.pinStatus()
      if (cancelled) return
      if (!st.hasPin) {
        setPhase('open')
        return
      }
      setPhase('locked')
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function refreshAutoLock() {
      try {
        const [enabled, raw] = await Promise.all([
          getSetting(PIN_ENABLED_KEY),
          getSetting(PIN_AUTO_LOCK_MINUTES_KEY)
        ])
        if (cancelled) return
        if (enabled !== '1') {
          setAutoLockMinutes(0)
          setOverlayLocked(false)
          return
        }
        setAutoLockMinutes(normalizePinAutoLockMinutes(raw))
      } catch {
        if (!cancelled) setAutoLockMinutes(0)
      }
    }
    const onSettingsChanged = () => void refreshAutoLock()
    void refreshAutoLock()
    window.addEventListener(PIN_SETTINGS_CHANGED_EVENT, onSettingsChanged)
    return () => {
      cancelled = true
      window.removeEventListener(PIN_SETTINGS_CHANGED_EVENT, onSettingsChanged)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'open' || overlayLocked || autoLockMinutes <= 0) return
    let timer: number | null = null

    const lockIfStillProtected = async () => {
      try {
        const [enabled, status] = await Promise.all([
          getSetting(PIN_ENABLED_KEY),
          window.api.pinStatus()
        ])
        if (enabled === '1' && status.hasPin) {
          setPin('')
          setErr(null)
          setOverlayLocked(true)
        }
      } catch {
        /* If the settings store cannot answer, leave the app usable. */
      }
    }

    const schedule = () => {
      if (timer !== null) window.clearTimeout(timer)
      timer = window.setTimeout(() => void lockIfStillProtected(), autoLockMinutes * 60_000)
    }

    schedule()
    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, schedule, { passive: true })
    }
    return () => {
      if (timer !== null) window.clearTimeout(timer)
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, schedule)
      }
    }
  }, [phase, overlayLocked, autoLockMinutes])

  async function tryUnlock() {
    setErr(null)
    const ok = await window.api.verifyPin(pin)
    if (!ok) {
      setErr(t('pin.wrong'))
      return
    }
    setPin('')
    if (phase === 'locked') setPhase('open')
    if (overlayLocked) setOverlayLocked(false)
  }

  if (phase === 'check') {
    return <LoadingScreen />
  }

  const lockScreen = (
    <div className="modal-backdrop p-s16">
      <div
        ref={trapRef}
        tabIndex={-1}
        className="modal full max-w-sm p-s24"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pin-gate-title"
      >
        <img
          className="pin-gate-mark"
          src={SUBTALLY_MARK_SRC}
          alt=""
          decoding="async"
        />
        <p id="pin-gate-title" className="center-text fs-18 fw-600">
          {t('pin.title')}
        </p>
        <p className="muted mt-s8 center-text fs-14">{t('pin.subtitle')}</p>
        <input
          type="password"
          inputMode="numeric"
          autoFocus
          className="input mt-s20 center-text fs-24 tracking-widest"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void tryUnlock()
          }}
          aria-label={t('pin.title')}
        />
        {err ? <p className="tone-danger mt-s12 center-text fs-14">{err}</p> : null}
        <button
          type="button"
          className="btn btn-primary mt-s20 full"
          onClick={() => void tryUnlock()}
        >
          {t('pin.unlock')}
        </button>
      </div>
    </div>
  )

  if (phase === 'locked') {
    return lockScreen
  }

  return (
    <>
      <div
        style={{ display: 'contents' }}
        aria-hidden={overlayLocked ? true : undefined}
        inert={overlayLocked}
      >
        {children}
      </div>
      {overlayLocked ? lockScreen : null}
    </>
  )
}

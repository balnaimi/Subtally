import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { getSetting, PIN_ENABLED_KEY } from '../db/repo'
import { consumeSkipNextPinLock } from '../lib/pinSession'
import { LoadingScreen } from './LoadingScreen'
import { SUBTALLY_MARK_SRC } from '../lib/publicAssets'

export function PinGate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const [phase, setPhase] = useState<'check' | 'open' | 'locked'>('check')
  const trapRef = useFocusTrap<HTMLDivElement>(phase === 'locked')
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

  async function tryUnlock() {
    setErr(null)
    const ok = await window.api.verifyPin(pin)
    if (ok) {
      setPhase('open')
      setPin('')
    } else {
      setErr(t('pin.wrong'))
    }
  }

  if (phase === 'check') {
    return <LoadingScreen />
  }

  if (phase === 'open') {
    return <>{children}</>
  }

  return (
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
}

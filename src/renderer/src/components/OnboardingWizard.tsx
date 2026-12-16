import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ONBOARDING_COMPLETE_KEY,
  PIN_ENABLED_KEY,
  PRIMARY_CURRENCY_KEY,
  insertWalletMethod,
  setSetting
} from '../db/repo'
import { markSkipNextPinLock } from '../lib/pinSession'
import { listCurrenciesSorted } from '../lib/currenciesData'
import { tCurrency, tPaymentService } from '../lib/i18nLabels'
import { PAYMENT_SERVICES } from '../lib/paymentCatalog'
import { SUBTALLY_MARK_SRC } from '../lib/publicAssets'
import { useUiDir } from '../hooks/useUiDir'

type Step = 'welcome' | 'currency' | 'pin' | 'payment'

const ONBOARDING_STEPS: readonly Step[] = ['welcome', 'currency', 'pin', 'payment']

export function OnboardingWizard({ onComplete }: { onComplete: () => void }) {
  const { t } = useTranslation()
  const dir = useUiDir()
  const [step, setStep] = useState<Step>('welcome')
  const currencies = useMemo(() => listCurrenciesSorted(), [])
  const [currencyCode, setCurrencyCode] = useState(() => currencies[0]?.code ?? 'QAR')

  const [wantPin, setWantPin] = useState(false)
  const [pin1, setPin1] = useState('')
  const [pin2, setPin2] = useState('')
  const [pinErr, setPinErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [payService, setPayService] = useState(PAYMENT_SERVICES[0]?.code ?? 'OTHER')
  const [payAccount, setPayAccount] = useState('')
  const [payErr, setPayErr] = useState<string | null>(null)

  async function savePrimaryAndContinue() {
    await setSetting(PRIMARY_CURRENCY_KEY, currencyCode.trim().toUpperCase())
    setStep('pin')
  }

  async function finishOnboarding() {
    setBusy(true)
    try {
      await setSetting(ONBOARDING_COMPLETE_KEY, '1')
      onComplete()
    } finally {
      setBusy(false)
    }
  }

  async function goFromPin() {
    setPinErr(null)
    if (pin1.length < 4) {
      setPinErr(t('pin.tooShort'))
      return
    }
    if (pin1 !== pin2) {
      setPinErr(t('pin.mismatch'))
      return
    }
    setBusy(true)
    try {
      const r = await window.api.setPin(pin1)
      if (!r.ok) {
        setPinErr(t('pin.setFailed'))
        return
      }
      await setSetting(PIN_ENABLED_KEY, '1')
      markSkipNextPinLock()
      setPin1('')
      setPin2('')
      setStep('payment')
    } finally {
      setBusy(false)
    }
  }

  async function addWalletAndFinish() {
    const acc = payAccount.trim()
    if (!acc) {
      setPayErr(t('onboarding.paymentAccountRequired'))
      return
    }
    setPayErr(null)
    setBusy(true)
    try {
      await insertWalletMethod({
        service_code: payService,
        account_text: acc,
        linked_card_id: null
      })
      await finishOnboarding()
    } finally {
      setBusy(false)
    }
  }

  const stepIndex = Math.max(0, ONBOARDING_STEPS.indexOf(step))

  return (
    <div className="onboarding" dir={dir}>
      <aside className="onboarding-brand">
        <div className="onboarding-brand-lockup">
          <img
            className="onboarding-brand-mark"
            src={SUBTALLY_MARK_SRC}
            alt=""
            decoding="async"
          />
          <span className="onboarding-brand-name">{t('app.title')}</span>
        </div>

        <div className="onboarding-brand-pitch">
          <p className="onboarding-brand-title">{t('app.tagline')}</p>
          <p className="onboarding-brand-copy">{t('app.subtitle')}</p>
        </div>

        <p className="onboarding-brand-foot">{t('layout.desktopOnly')}</p>
      </aside>

      <main className="onboarding-main">
        <div className="onboarding-progress" aria-hidden="true">
          {ONBOARDING_STEPS.map((s, i) => (
            <span key={s} className={i <= stepIndex ? 'on' : ''} />
          ))}
        </div>

        <div className="onboarding-card">
          {step === 'welcome' ? (
            <>
              <img
                className="onboarding-card-mark"
                src={SUBTALLY_MARK_SRC}
                alt=""
                decoding="async"
              />
              <h1 className="onboarding-title">{t('onboarding.welcomeTitle')}</h1>
              <p className="fs-14 leading-relaxed muted">{t('onboarding.welcomeBody')}</p>
              <button
                type="button"
                className="btn btn-primary full py-s12 fs-15"
                onClick={() => setStep('currency')}
              >
                {t('onboarding.start')}
              </button>
            </>
          ) : null}

          {step === 'currency' ? (
            <>
              <h2 className="onboarding-title fs-22">{t('onboarding.currencyTitle')}</h2>
              <p className="fs-14 leading-relaxed muted">{t('onboarding.currencyHint')}</p>
              <select
                className="select fs-16"
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {tCurrency(t, c.code)}
                  </option>
                ))}
              </select>
              <div className="row gap-s12">
                <button
                  type="button"
                  className="btn btn-secondary grow"
                  onClick={() => setStep('welcome')}
                >
                  {t('common.back')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary grow"
                  onClick={() => void savePrimaryAndContinue()}
                >
                  {t('onboarding.continue')}
                </button>
              </div>
            </>
          ) : null}

          {step === 'pin' ? (
            <>
              <h2 className="onboarding-title fs-22">{t('onboarding.pinTitle')}</h2>
              <p className="fs-14 leading-relaxed muted">{t('onboarding.pinHint')}</p>
              <label className="row cursor-pointer gap-s10 fs-14">
                <input
                  type="checkbox"
                  className="checkbox sq-s16"
                  checked={wantPin}
                  onChange={(e) => {
                    setWantPin(e.target.checked)
                    setPinErr(null)
                  }}
                />
                {t('onboarding.pinEnableChoice')}
              </label>
              {wantPin ? (
                <div className="grid gap-s12 grid-cols-2">
                  <div>
                    <label className="label">{t('settings.pinOnce')}</label>
                    <input
                      type="password"
                      className="input"
                      inputMode="numeric"
                      value={pin1}
                      onChange={(e) => setPin1(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    />
                  </div>
                  <div>
                    <label className="label">{t('settings.pinTwice')}</label>
                    <input
                      type="password"
                      className="input"
                      inputMode="numeric"
                      value={pin2}
                      onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    />
                  </div>
                </div>
              ) : null}
              {pinErr ? <p className="tone-danger fs-14">{pinErr}</p> : null}
              <div className="row gap-s12">
                <button
                  type="button"
                  className="btn btn-secondary grow"
                  onClick={() => setStep('currency')}
                  disabled={busy}
                >
                  {t('common.back')}
                </button>
                {wantPin ? (
                  <button
                    type="button"
                    className="btn btn-primary grow"
                    disabled={busy}
                    onClick={() => void goFromPin()}
                  >
                    {t('onboarding.continue')}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary grow"
                    disabled={busy}
                    onClick={() => setStep('payment')}
                  >
                    {t('onboarding.skipPin')}
                  </button>
                )}
              </div>
            </>
          ) : null}

          {step === 'payment' ? (
            <>
              <h2 className="onboarding-title fs-22">{t('onboarding.paymentTitle')}</h2>
              <p className="fs-14 leading-relaxed muted">{t('onboarding.paymentHint')}</p>
              <div>
                <label className="label">{t('payment.serviceName')}</label>
                <select
                  className="select"
                  value={payService}
                  onChange={(e) => setPayService(e.target.value)}
                >
                  {PAYMENT_SERVICES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {tPaymentService(t, s.code)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">{t('payment.accountOnService')}</label>
                <input
                  className="input"
                  value={payAccount}
                  onChange={(e) => {
                    setPayAccount(e.target.value)
                    setPayErr(null)
                  }}
                  placeholder={t('onboarding.paymentAccountPlaceholder')}
                />
              </div>
              {payErr ? <p className="tone-danger fs-14">{payErr}</p> : null}
              <div className="col gap-s12">
                <button
                  type="button"
                  className="btn btn-primary full"
                  disabled={busy}
                  onClick={() => void addWalletAndFinish()}
                >
                  {t('onboarding.addPaymentAndFinish')}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary full"
                  disabled={busy}
                  onClick={() => void finishOnboarding()}
                >
                  {t('onboarding.skipPayment')}
                </button>
              </div>
              <button
                type="button"
                className="full fs-13 muted hover-underline"
                onClick={() => setStep('pin')}
              >
                {t('common.back')}
              </button>
            </>
          ) : null}
        </div>
      </main>
    </div>
  )
}

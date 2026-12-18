import { useTranslation } from 'react-i18next'
import type { PlatformType, SubscriptionFormValues } from '../../types'
import { platformTypeI18nKey, showWebsiteField } from '../../lib/platformIdentity'
import { WebsiteField } from './WebsiteField'
import { RecoveryFields } from './RecoveryFields'
import type { SetField } from './types'

export function IdentityFields({ v, setField }: { v: SubscriptionFormValues; setField: SetField }) {
  const { t } = useTranslation()
  const platform = v.platform_type
  const websiteVisible = showWebsiteField(platform)

  function selectPlatform(p: PlatformType) {
    setField('platform_type', p)
    if (p === 'app') setField('website_url', '')
  }

  return (
    <div className="card stack-s16">
      <div>
        <p className="fs-14 fw-600">{t('form.identitySection')}</p>
        <p className="mt-s2 fs-12 muted">{t('form.identitySectionHint')}</p>
      </div>

      <div>
        <label className="label">{t('form.platformType')}</label>
        <div className="row row-wrap gap-s8">
          {(['website', 'app', 'both'] as PlatformType[]).map((p) => (
            <button
              key={p}
              type="button"
              className={platform === p ? 'choice-active' : 'choice-idle'}
              onClick={() => selectPlatform(p)}
            >
              {t(platformTypeI18nKey(p))}
            </button>
          ))}
        </div>
      </div>

      {websiteVisible ? (
        <WebsiteField
          websiteUrl={v.website_url}
          onChange={(value) => setField('website_url', value)}
        />
      ) : null}

      <div>
        <label className="label" htmlFor="field-holder">
          {t('form.holder')}
        </label>
        <input
          id="field-holder"
          className="input"
          value={v.holder}
          onChange={(e) => setField('holder', e.target.value)}
          placeholder={t('form.holderPlaceholder')}
          autoComplete="off"
        />
        <p className="mt-s6 fs-12 muted">{t('form.holderHint')}</p>
      </div>

      <div>
        <label className="label" htmlFor="field-loginusername">
          {t('form.loginUsername')}
        </label>
        <input
          id="field-loginusername"
          className="input"
          dir="ltr"
          value={v.login_username}
          onChange={(e) => setField('login_username', e.target.value)}
          placeholder={t('form.loginUsernamePlaceholder')}
          autoComplete="off"
        />
      </div>

      <div>
        <label className="label" htmlFor="field-loginemail">
          {t('form.loginEmail')}
        </label>
        <input
          id="field-loginemail"
          className="input"
          type="text"
          dir="ltr"
          value={v.account_label}
          onChange={(e) => setField('account_label', e.target.value)}
          placeholder={t('form.loginEmailPlaceholder')}
          autoComplete="off"
        />
      </div>

      <div>
        <label className="label" htmlFor="field-loginphone">
          {t('form.loginPhone')}
        </label>
        <input
          id="field-loginphone"
          className="input"
          type="tel"
          dir="ltr"
          value={v.login_phone}
          onChange={(e) => setField('login_phone', e.target.value)}
          placeholder={t('form.loginPhonePlaceholder')}
          autoComplete="off"
        />
        <p className="mt-s6 fs-12 muted">{t('form.loginIdentityHint')}</p>
      </div>

      <RecoveryFields v={v} setField={setField} />
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { type AppLocale, persistAppLocale } from '../../lib/appLocale'

export type LanguageSectionProps = {
  appLanguage: AppLocale
  setAppLanguage: (locale: AppLocale) => void
}

export function LanguageSection({ appLanguage, setAppLanguage }: LanguageSectionProps) {
  const { t } = useTranslation()

  async function changeAppLanguage(next: AppLocale) {
    if (next === appLanguage) return
    await persistAppLocale(next)
    setAppLanguage(next)
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('settings.languageTitle')}</h3>
      <p className="fs-14 leading-relaxed muted">{t('settings.languageHint')}</p>
      <div className="row row-wrap gap-s8">
        <button
          type="button"
          className={appLanguage === 'ar' ? 'choice-active' : 'choice-idle'}
          onClick={() => void changeAppLanguage('ar')}
        >
          {t('settings.languageArabic')}
        </button>
        <button
          type="button"
          className={appLanguage === 'en' ? 'choice-active' : 'choice-idle'}
          onClick={() => void changeAppLanguage('en')}
        >
          {t('settings.languageEnglish')}
        </button>
      </div>
    </section>
  )
}

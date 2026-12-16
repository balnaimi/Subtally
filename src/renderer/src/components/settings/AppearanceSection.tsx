import { useTranslation } from 'react-i18next'
import { persistThemePreference } from '../../lib/theme'
import type { ThemePreference } from '../../../../shared/types'

export type AppearanceSectionProps = {
  themeMode: ThemePreference
  setThemeMode: (mode: ThemePreference) => void
}

export function AppearanceSection({ themeMode, setThemeMode }: AppearanceSectionProps) {
  const { t } = useTranslation()

  function changeThemeMode(next: ThemePreference) {
    setThemeMode(next)
    persistThemePreference(next)
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('settings.appearanceTitle')}</h3>
      <p className="fs-14 leading-relaxed muted">{t('settings.appearanceHint')}</p>
      <div className="row row-wrap gap-s8">
        {(['light', 'dark', 'system'] as ThemePreference[]).map((mode) => (
          <button
            key={mode}
            type="button"
            className={themeMode === mode ? 'choice-active' : 'choice-idle'}
            onClick={() => void changeThemeMode(mode)}
          >
            {t(`settings.themeMode.${mode}`)}
          </button>
        ))}
      </div>
    </section>
  )
}

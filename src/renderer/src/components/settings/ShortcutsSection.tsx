import { useTranslation } from 'react-i18next'

export function ShortcutsSection() {
  const { t } = useTranslation()

  return (
    <section className="card stack-s12">
      <h3 className="fs-16 fw-600">{t('settings.shortcutsTitle')}</h3>
      <p className="fs-14 muted">{t('settings.shortcutsHint')}</p>
      <ul className="stack-s8 fs-14">
        <li>
          <kbd className="r-xs bordered bg-surface-2 px-s6 py-s2 mono fs-12">
            {t('shortcuts.paletteKeys')}
          </kbd>{' '}
          — {t('shortcuts.palette')}
        </li>
        <li>
          <kbd className="r-xs bordered bg-surface-2 px-s6 py-s2 mono fs-12">
            {t('shortcuts.newKeys')}
          </kbd>{' '}
          — {t('shortcuts.new')}
        </li>
        <li>
          <kbd className="r-xs bordered bg-surface-2 px-s6 py-s2 mono fs-12">
            {t('shortcuts.helpKeys')}
          </kbd>{' '}
          — {t('shortcuts.help')}
        </li>
        <li>
          <kbd className="r-xs bordered bg-surface-2 px-s6 py-s2 mono fs-12">
            {t('shortcuts.guideKeys')}
          </kbd>{' '}
          — {t('shortcuts.guide')}
        </li>
      </ul>
    </section>
  )
}

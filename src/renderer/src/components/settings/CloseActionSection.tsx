import { useTranslation } from 'react-i18next'
import { setSetting } from '../../db/repo'
import { CLOSE_ACTION_KEY } from '../../lib/settingsKeys'

export type CloseActionPref = 'ask' | 'tray' | 'quit'

export type CloseActionSectionProps = {
  closeAction: CloseActionPref
  setCloseAction: (action: CloseActionPref) => void
}

export function CloseActionSection({ closeAction, setCloseAction }: CloseActionSectionProps) {
  const { t } = useTranslation()

  async function changeCloseAction(next: CloseActionPref) {
    setCloseAction(next)
    await setSetting(CLOSE_ACTION_KEY, next)
  }

  return (
    <section className="card stack-s16">
      <h3 className="fs-16 fw-600">{t('settings.closeActionTitle')}</h3>
      <p className="fs-14 leading-relaxed muted">{t('settings.closeActionHint')}</p>
      <div className="row row-wrap gap-s8">
        {(
          [
            ['ask', t('settings.closeActionAsk')] as const,
            ['tray', t('settings.closeActionTray')] as const,
            ['quit', t('settings.closeActionQuit')] as const
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={closeAction === id ? 'choice-active' : 'choice-idle'}
            onClick={() => void changeCloseAction(id)}
          >
            {label}
          </button>
        ))}
      </div>
    </section>
  )
}

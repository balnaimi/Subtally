import { useCallback, useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { ThemePreference } from '../../../shared/types'
import { SUBTALLY_MARK_SRC } from '../lib/publicAssets'
import { Icon } from '../icons'
import { FooterAutoBackupStatus } from './FooterAutoBackupStatus'
import { AboutDialog } from './AboutDialog'
import { CloseChoiceDialog } from './CloseChoiceDialog'
import { UndoToast } from './UndoToast'
import { CommandPalette } from './CommandPalette'
import { ShortcutsHelpDialog } from './ShortcutsHelpDialog'
import { UpdateDialog } from './UpdateDialog'
import UpdateNotice from './UpdateNotice'
import { useAppUpdateCheck } from '../hooks/useAppUpdateCheck'
import { useAutoBackupStatus, isAutoBackupStatusBusy } from '../hooks/useAutoBackupStatus'
import { useCloseChoiceListener } from '../hooks/useCloseChoiceListener'
import { useDesktopReminders } from '../hooks/useDesktopReminders'
import { useNotificationNavigation } from '../hooks/useNotificationNavigation'
import { useAppVersion } from '../hooks/useAppVersion'
import { useGlobalShortcuts } from '../hooks/useGlobalShortcuts'
import { persistAppLocale, type AppLocale } from '../lib/appLocale'
import {
  applyThemeMode,
  loadThemePreference,
  persistThemePreference,
  watchSystemTheme
} from '../lib/theme'

function navActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/' || pathname.startsWith('/sub')
  if (to === '/accounts') return pathname === '/accounts' || pathname === '/list'
  return pathname === to || pathname.startsWith(`${to}/`)
}

const THEME_OPTIONS: Array<{
  value: ThemePreference
  icon: 'monitor' | 'sun' | 'moon'
  label: string
}> = [
  { value: 'system', icon: 'monitor', label: 'nav.themeSystem' },
  { value: 'light', icon: 'sun', label: 'nav.themeLight' },
  { value: 'dark', icon: 'moon', label: 'nav.themeDark' }
]

/** App shell: top command bar, English/Arabic switch, tri-state theme and update notice. */
export function Layout() {
  const { t, i18n } = useTranslation()
  const appVersion = useAppVersion()
  const loc = useLocation()
  const nav = useNavigate()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [themePreference, setThemePreference] = useState<ThemePreference>(loadThemePreference)
  const {
    state: updateState,
    dialogOpen,
    setDialogOpen,
    dismissDialog,
    openDialog
  } = useAppUpdateCheck()
  const { open: closeChoiceOpen, setOpen: setCloseChoiceOpen } = useCloseChoiceListener()
  const autoBackupStatus = useAutoBackupStatus()
  useDesktopReminders()
  useNotificationNavigation()

  // Keep the effective theme in sync with the OS while the preference is `system`.
  useEffect(() => {
    applyThemeMode(themePreference)
    if (themePreference !== 'system') return
    return watchSystemTheme(() => applyThemeMode('system'))
  }, [themePreference])

  useGlobalShortcuts({
    paletteOpen,
    helpOpen,
    aboutOpen,
    closeChoiceOpen,
    onPalette: () => setPaletteOpen(true),
    onNew: () => nav('/new'),
    onHelp: () => setHelpOpen(true),
    onGuide: () => nav('/guide'),
    onCloseOverlay: () => {
      setPaletteOpen(false)
      setHelpOpen(false)
      setAboutOpen(false)
      setCloseChoiceOpen(false)
    }
  })

  const changeTheme = useCallback((next: ThemePreference) => {
    persistThemePreference(next)
    setThemePreference(next)
  }, [])

  const language: AppLocale = i18n.language === 'en' ? 'en' : 'ar'

  const navItems = [
    { to: '/', label: t('nav.home'), icon: 'home' as const },
    { to: '/accounts', label: t('nav.accounts'), icon: 'accounts' as const },
    { to: '/payments', label: t('nav.payments'), icon: 'payments' as const },
    { to: '/insights', label: t('nav.insights'), icon: 'insights' as const },
    { to: '/settings', label: t('nav.settings'), icon: 'settings' as const }
  ]

  const updateAvailable = updateState.status === 'available' && updateState.latest

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand-lockup" aria-label={t('app.title')}>
            <img className="brand-mark" src={SUBTALLY_MARK_SRC} alt="" decoding="async" />
            <span className="brand-copy">
              <span className="brand-name">
                {t('app.title')}
                <span className="brand-dot">.</span>
              </span>
              <span className="brand-tagline">{t('app.subtitle')}</span>
            </span>
          </Link>

          <nav className="topbar-nav" aria-label={t('nav.primary')}>
            {navItems.map(({ to, label, icon }) => (
              <Link
                key={to}
                to={to}
                className={`nav-item${navActive(loc.pathname, to) ? ' active' : ''}`}
              >
                {/* Size comes from the SVG itself, never from a class that may be missing. */}
                <Icon name={icon} size={17} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="search-trigger"
              onClick={() => setPaletteOpen(true)}
              title={t('commandPalette.openLabel')}
              aria-label={t('commandPalette.openLabel')}
            >
              <Icon name="search" size={16} />
              <kbd>Ctrl K</kbd>
            </button>

            <Link to="/new" className="btn btn-primary btn-sm topbar-add">
              <Icon name="plus" size={15} />
              <span>{t('nav.add')}</span>
            </Link>

            {updateAvailable ? (
              <button
                type="button"
                className="icon-btn topbar-icon"
                onClick={openDialog}
                title={t('updates.availableShort', { version: updateState.latest })}
                aria-label={t('updates.availableShort', { version: updateState.latest })}
              >
                <Icon name="download" size={16} />
              </button>
            ) : null}

            <div className="theme-toggle" role="group" aria-label={t('settings.appearanceTitle')}>
              {THEME_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={themePreference === option.value ? 'on' : ''}
                  onClick={() => changeTheme(option.value)}
                  title={t(option.label)}
                  aria-label={t(option.label)}
                  aria-pressed={themePreference === option.value}
                >
                  <Icon name={option.icon} size={14} />
                </button>
              ))}
            </div>

            <div className="lang-toggle" role="group" aria-label={t('settings.languageTitle')}>
              <button
                type="button"
                className={language === 'en' ? 'on' : ''}
                aria-pressed={language === 'en'}
                onClick={() => void persistAppLocale('en')}
              >
                {t('nav.english')}
              </button>
              <button
                type="button"
                className={language === 'ar' ? 'on' : ''}
                aria-pressed={language === 'ar'}
                onClick={() => void persistAppLocale('ar')}
              >
                {t('nav.arabic')}
              </button>
            </div>

            <Link
              to="/guide"
              className="icon-btn topbar-icon no-underline"
              title={`${t('guide.open')} (F1)`}
              aria-label={`${t('guide.open')} (F1)`}
            >
              <Icon name="help" size={16} />
            </Link>

            <button
              type="button"
              className="icon-btn topbar-icon"
              onClick={() => setAboutOpen(true)}
              title={t('about.label')}
              aria-label={t('about.label')}
            >
              <Icon name="info" size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="main">
        <div className="main-scroll">
          <div className="main-inner">
            {updateAvailable && updateState.latest ? (
              <UpdateNotice
                latest={updateState.latest}
                downloadUrl={updateState.downloadUrl ?? ''}
                sourceUrl={updateState.releaseUrl ?? ''}
                canDownload={updateState.canDownload}
                onDismiss={dismissDialog}
              />
            ) : null}
            <Outlet />
          </div>
        </div>

        <footer className="app-footer">
          <span>
            {t('app.title')} · v{appVersion}
          </span>
          <FooterAutoBackupStatus status={autoBackupStatus} />
        </footer>
      </div>

      <UndoToast />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ShortcutsHelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <CloseChoiceDialog
        open={closeChoiceOpen}
        onCancel={() => setCloseChoiceOpen(false)}
        backupBusy={isAutoBackupStatusBusy(autoBackupStatus.phase)}
      />
      <UpdateDialog
        open={dialogOpen}
        state={updateState}
        currentVersion={appVersion}
        onClose={() => setDialogOpen(false)}
        onDismiss={updateAvailable ? dismissDialog : undefined}
      />
    </div>
  )
}

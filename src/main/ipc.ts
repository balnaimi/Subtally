import { app, clipboard, ipcMain } from 'electron'
import type { AppState, Language } from '../shared/types'
import { checkForUpdates } from './updates'

export interface CoreIpcHost {
  /** Current UI language, persisted by the host (SQLite settings table). */
  getLanguage: () => Language
  /** Persist the UI language chosen from the top bar language switch. */
  setLanguage: (language: Language) => void
}

/**
 * Core IPC surface: app state, language preference, clipboard and the GitHub
 * update check.
 *
 * Application-specific channels (database, backups, PIN, notifications…) are
 * registered by the host next to the code that owns them.
 */
export function registerCoreIpc(host: CoreIpcHost): void {
  ipcMain.handle('app:getState', (): AppState => ({
    settings: { language: host.getLanguage() },
    version: app.getVersion()
  }))

  ipcMain.handle('settings:setLanguage', (_e, language: Language) => {
    // Ignore anything that is not a supported locale.
    if (language !== 'ar' && language !== 'en') return
    host.setLanguage(language)
  })

  ipcMain.handle('clipboard:write', (_e, text: string) => {
    clipboard.writeText(String(text ?? ''))
  })

  ipcMain.handle('clipboard:readText', () => clipboard.readText())

  ipcMain.handle('updates:check', () => checkForUpdates())
}

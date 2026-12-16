import localeAr from '../shared/locales/ar'
import localeEn from '../shared/locales/en'
import type Database from 'better-sqlite3'

export type UiLocale = 'ar' | 'en'

const APP_LANGUAGE_KEY = 'app_language'

export function readUiLocale(database: Database.Database | null): UiLocale {
  if (!database) return 'en'
  try {
    const row = database
      .prepare('SELECT value FROM settings WHERE key = ? LIMIT 1')
      .get(APP_LANGUAGE_KEY) as { value: string } | undefined
    return row?.value === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export function electronUiStrings(
  database: Database.Database | null
): (typeof localeAr)['electron'] {
  return readUiLocale(database) === 'en' ? localeEn.electron : localeAr.electron
}

export function electronFatalStartupDialog(
  database: Database.Database | null,
  detail: string,
  dbPath: string
): { title: string; body: string } {
  const e = electronUiStrings(database)
  return {
    title: e.fatalStartupTitle,
    body: e.fatalStartupBody.replace('{{detail}}', detail).replace('{{dbPath}}', dbPath)
  }
}

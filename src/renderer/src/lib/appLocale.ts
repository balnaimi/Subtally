import i18n from '../i18n'
import { APP_LANGUAGE_KEY, getSetting, setSetting } from '../db/repo'

export type AppLocale = 'ar' | 'en'

export { APP_LANGUAGE_KEY }

export const APP_LOCALE_STORAGE_KEY = 'subtally_lang'

export function isAppLocale(value: string | null | undefined): value is AppLocale {
  return value === 'ar' || value === 'en'
}

export function applyDocumentLocale(locale: AppLocale): void {
  const root = document.documentElement
  root.lang = locale
  root.dir = locale === 'ar' ? 'rtl' : 'ltr'
}

export function cacheAppLocale(locale: AppLocale): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(APP_LOCALE_STORAGE_KEY, locale)
  }
}

export function readCachedAppLocale(): AppLocale | null {
  if (typeof localStorage === 'undefined') return null
  const v = localStorage.getItem(APP_LOCALE_STORAGE_KEY)
  return isAppLocale(v) ? v : null
}

/** Persist the locale to the database + localStorage and switch i18n + direction. */
export async function persistAppLocale(locale: AppLocale): Promise<void> {
  cacheAppLocale(locale)
  await setSetting(APP_LANGUAGE_KEY, locale)
  await i18n.changeLanguage(locale)
  applyDocumentLocale(locale)
}

/**
 * Resolve the UI language: saved database value first, then the cached value,
 * then English. The system locale never overrides the English-first default.
 */
export async function loadAppLocale(): Promise<AppLocale> {
  try {
    const fromDb = await getSetting(APP_LANGUAGE_KEY)
    if (isAppLocale(fromDb)) {
      cacheAppLocale(fromDb)
      return fromDb
    }
  } catch {
    /* database not ready yet */
  }
  const cached = readCachedAppLocale()
  if (cached) return cached
  return 'en'
}

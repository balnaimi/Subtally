import type { Language } from './types'

/** Plural categories used by the Arabic and English locale bundles. */
export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

/**
 * CLDR plural category for `count` in the given app language.
 *
 * Uses the platform `Intl.PluralRules`, which is the same rule set i18next
 * applies in the renderer, so the main process selects identical forms.
 */
export function pluralCategory(locale: Language, count: number): PluralCategory {
  return new Intl.PluralRules(locale).select(count) as PluralCategory
}

/**
 * Pick a plural form from a flat section of a locale bundle.
 *
 * The main process reads the locale objects directly (no i18next instance), so
 * it needs the `_zero`/`_one`/`_two`/`_few`/`_many`/`_other` suffix selection
 * done by hand. Falls back to `_other`, then to the base key.
 */
export function selectPlural(
  bundle: unknown,
  baseKey: string,
  count: number,
  locale: Language
): string {
  const record = (bundle ?? {}) as Record<string, string | undefined>
  const direct = record[baseKey]
  if (direct) return direct
  const category = pluralCategory(locale, count)
  return (
    record[`${baseKey}_${category}`] ?? record[`${baseKey}_other`] ?? record[baseKey] ?? baseKey
  )
}

/**
 * Locale-aware number, money and date formatting, shared by the main process
 * and the renderer.
 *
 * Digits stay Latin (ASCII) in both languages to match the app's design: Arabic
 * uses the `ar-EG-u-nu-latn` tag so grouping and localisation apply while
 * numerals remain `0-9`. Amounts always keep two fraction digits.
 */

export type FormatLocale = 'ar' | 'en'

const AR_LATIN = 'ar-EG-u-nu-latn'
const EN = 'en-GB'

/** Normalise an i18next language tag to a supported formatting locale. */
export function toFormatLocale(language: string | null | undefined): FormatLocale {
  return language === 'ar' ? 'ar' : 'en'
}

function intlLocale(locale: FormatLocale): string {
  return locale === 'ar' ? AR_LATIN : EN
}

/** Format a number (counts, statistics) with grouping and Latin digits. */
export function formatNumber(
  value: number,
  locale: FormatLocale,
  options?: Intl.NumberFormatOptions
): string {
  const n = Number.isFinite(value) ? value : 0
  try {
    return new Intl.NumberFormat(intlLocale(locale), options).format(n)
  } catch {
    return String(n)
  }
}

/** Format a money amount and its currency code, e.g. `1,234.50 QAR`. */
export function formatMoney(amount: number, currencyCode: string, locale: FormatLocale): string {
  const code = (currencyCode ?? '').trim()
  const value = formatNumber(amount, locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return code ? `${value} ${code}` : value
}

function parseIsoDate(iso: string | null | undefined): Date | null {
  const raw = (iso ?? '').trim()
  if (!raw) return null
  // Calendar days are stored as `YYYY-MM-DD`; build them in local time so the
  // displayed day never shifts across the UTC boundary.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw)
  if (dateOnly) {
    const date = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    return Number.isNaN(date.getTime()) ? null : date
  }
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Format an ISO date for the UI; returns an em dash for empty/invalid input. */
export function formatDate(iso: string | null | undefined, locale: FormatLocale): string {
  const date = parseIsoDate(iso)
  if (!date) return '—'
  try {
    return new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: 'medium' }).format(date)
  } catch {
    return '—'
  }
}

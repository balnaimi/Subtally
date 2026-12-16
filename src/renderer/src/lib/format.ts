/**
 * Renderer-facing formatting helpers.
 *
 * The implementation lives in `src/shared/format.ts` so the main process can
 * format notification bodies the same way the UI formats amounts and dates.
 */
export {
  formatDate,
  formatMoney,
  formatNumber,
  toFormatLocale,
  type FormatLocale
} from '../../../shared/format'

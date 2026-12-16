/** RTL-safe display: amount + code on clear lines (avoids mixed bidirectional runs). */

import { useTranslation } from 'react-i18next'
import { formatNumber, toFormatLocale } from '../lib/format'

export function DualCurrencyAmounts({
  originalAmount,
  originalCode,
  approxAmount,
  approxCode,
  size = 'default',
  className = ''
}: {
  originalAmount: number | string
  originalCode: string
  approxAmount?: number | null
  approxCode: string
  size?: 'default' | 'sm' | 'xs'
  className?: string
}) {
  const { i18n } = useTranslation()
  const locale = toFormatLocale(i18n.language)
  const money = (value: number): string =>
    formatNumber(value, locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const originalText =
    typeof originalAmount === 'number' && Number.isFinite(originalAmount)
      ? money(originalAmount)
      : String(originalAmount)
  const small = size === 'sm' || size === 'xs'
  const xs = size === 'xs'
  return (
    <div
      className={`col row-start ${xs ? 'gap-s0 fs-11 leading-tight' : 'gap-s2'} ${small && !xs ? 'fs-12' : ''} ${!small ? 'fs-14' : ''} ${className}`.trim()}
    >
      <span
        dir="ltr"
        className="inline-flex max-w-full row-wrap row-baseline row-end-x gap-s6 tabular fw-500"
      >
        <span>{originalText}</span>
        <span className="grow-0 muted">{originalCode}</span>
      </span>
      {approxAmount != null && Number.isFinite(approxAmount) ? (
        <span
          dir="ltr"
          className="inline-flex max-w-full row-wrap row-baseline row-end-x gap-s4 tabular muted"
        >
          <span className="">≈</span>
          <span>{money(approxAmount)}</span>
          <span className="grow-0">{approxCode}</span>
        </span>
      ) : null}
    </div>
  )
}

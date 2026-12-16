import type { ChangeEvent, MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'

type Props = {
  pinned: boolean
  onToggle: () => void
  className?: string
  /** `compact` for account lists; `labeled` for detail with explanation. */
  variant?: 'compact' | 'labeled'
}

function stopBubble(e: MouseEvent) {
  e.stopPropagation()
}

export function PinToggleButton({ pinned, onToggle, className = '', variant = 'labeled' }: Props) {
  const { t } = useTranslation()
  const label = t('accounts.pinToHomeLabel')
  const hint = t('accounts.pinToHomeHint')
  const short = t('accounts.pinToHomeShort')

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    e.stopPropagation()
    if (e.target.checked !== pinned) onToggle()
  }

  if (variant === 'compact') {
    return (
      <label
        className={`inline-flex grow-0 cursor-pointer gap-s6 r-sm bordered px-s8 py-s4 fs-12 ${
          pinned ? 'bordered-warning bg-warning-soft tone-warning' : 'bordered bg-surface-2 muted'
        } ${className}`.trim()}
        title={hint}
        onClick={stopBubble}
      >
        <input
          type="checkbox"
          className="sq-s14 grow-0 r-xs bordered tone-success"
          checked={pinned}
          onChange={handleChange}
          onClick={stopBubble}
          aria-label={label}
        />
        <span className="nowrap fw-500 leading-none">{short}</span>
      </label>
    )
  }

  return (
    <label
      className={`row max-w-md cursor-pointer row-start gap-s10 r-md bordered px-s12 py-s10 start-text ${
        pinned ? 'bordered-warning bg-warning-soft' : 'bordered bg-surface-2'
      } ${className}`.trim()}
      onClick={stopBubble}
    >
      <input
        type="checkbox"
        className="mt-s2 sq-s16 grow-0 r-xs bordered tone-success"
        checked={pinned}
        onChange={handleChange}
        onClick={stopBubble}
        aria-label={label}
      />
      <span className="min-0">
        <span className="block fs-14 fw-500">{label}</span>
        <span className="mt-s2 block fs-12 leading-relaxed muted">{hint}</span>
      </span>
    </label>
  )
}

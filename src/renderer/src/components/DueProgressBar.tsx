import { useTranslation } from 'react-i18next'
import {
  computeDueProgress,
  dueProgressTone,
  DUE_TONE_BAR,
  DUE_TONE_TRACK,
  dueProgressWidthPercent,
  relativeDueCaption,
  type DueProgressInput
} from '../lib/dueProgress'

export function DueProgressBar({
  sub,
  size = 'sm',
  showCaption = true
}: {
  sub: DueProgressInput
  size?: 'sm' | 'md'
  showCaption?: boolean
}) {
  const { t } = useTranslation()
  const p = computeDueProgress(sub)
  if (!p) return null
  const tone = dueProgressTone(p)
  const w = dueProgressWidthPercent(p)
  const barH = size === 'md' ? 'h-s10' : 'h-s6'
  const caption = relativeDueCaption(t, p)

  return (
    <div className={size === 'md' ? 'full max-w-md' : 'full min-0 max-w-full'}>
      <div
        className={`overflow-hidden r-full ${DUE_TONE_TRACK[tone]} ${barH} sh-inner`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(w)}
        aria-label={caption}
      >
        {/* The tone colour marks overdue/due; the fill animates smoothly. */}
        <div
          className={`${DUE_TONE_BAR[tone]} ${barH} r-full transition-width`}
          style={{ width: `${w}%` }}
        />
      </div>
      {showCaption ? (
        <p
          className={`mt-s6 fs-12 fw-500 leading-tight ${
            tone === 'overdue' || tone === 'due'
              ? 'tone-danger'
              : tone === 'urgent'
                ? 'tone-warning'
                : tone === 'warn'
                  ? 'tone-warning'
                  : 'muted'
          }`}
        >
          {caption}
        </p>
      ) : null}
    </div>
  )
}

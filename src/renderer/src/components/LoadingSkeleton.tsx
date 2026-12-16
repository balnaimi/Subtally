import { useTranslation } from 'react-i18next'

export function StatsGridSkeleton() {
  const { t } = useTranslation()
  return (
    <div className="grid gap-s20 grid-cols-2" aria-busy="true" aria-label={t('common.loading')}>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="card fade-in stack-s12">
          <div className="h-s16 w-s160 r-xs bg-surface-2" />
          <div className="h-s32 w-s240 r-xs bg-surface-2" />
          <div className="h-s12 w-33 r-xs bg-surface-2" />
        </div>
      ))}
      <div className="col-span-2 card fade-in stack-s8">
        <div className="h-s16 w-25 r-xs bg-surface-2" />
        <div className="h-s16 w-17 r-xs bg-surface-2" />
      </div>
    </div>
  )
}

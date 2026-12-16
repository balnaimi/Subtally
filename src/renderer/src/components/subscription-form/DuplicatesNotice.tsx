import { useTranslation } from 'react-i18next'

export function DuplicatesNotice({ duplicates }: { duplicates: { id: number; title: string }[] }) {
  const { t } = useTranslation()
  return (
    <div className="callout-muted fs-14" role="status">
      <p className="fw-500">{t('form.duplicateWarningTitle')}</p>
      <ul className="mt-s8 list-disc">
        {duplicates.slice(0, 5).map((d) => (
          <li key={d.id}>{d.title}</li>
        ))}
      </ul>
      <p className="mt-s8 fs-12 muted">{t('form.duplicateWarningHint')}</p>
    </div>
  )
}

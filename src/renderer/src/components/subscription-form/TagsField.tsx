import { useTranslation } from 'react-i18next'
import { TagPicker } from '../TagPicker'

export function TagsField({
  tags,
  available,
  onChange
}: {
  tags: string
  available: { id: number; name: string }[]
  onChange: (tags: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="label">{t('form.tags')}</label>
      <p className="mb-s8 fs-12 muted">{t('form.tagsHint')}</p>
      <TagPicker value={tags} available={available} onChange={onChange} />
    </div>
  )
}

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { joinTags, parseTags } from '../lib/tags'

interface TagPickerProps {
  value: string
  available: { id: number; name: string }[]
  onChange: (value: string) => void
}

export function TagPicker({ value, available, onChange }: TagPickerProps) {
  const { t } = useTranslation()
  const selected = useMemo(() => parseTags(value), [value])
  const selectedKeys = useMemo(() => new Set(selected.map((x) => x.toLowerCase())), [selected])
  const [draft, setDraft] = useState('')

  function toggle(name: string) {
    const key = name.toLowerCase()
    const next = selectedKeys.has(key)
      ? selected.filter((x) => x.toLowerCase() !== key)
      : [...selected, name]
    onChange(joinTags(next) ?? '')
  }

  function addDraft() {
    const name = draft.trim()
    if (!name) return
    const next = joinTags([...selected, name]) ?? ''
    onChange(next)
    setDraft('')
  }

  return (
    <div className="stack-s12">
      {available.length > 0 ? (
        <div className="row row-wrap gap-s6">
          {available.map((tag) => {
            const active = selectedKeys.has(tag.name.toLowerCase())
            return (
              <button
                key={tag.id}
                type="button"
                className={active ? 'chip chip-active' : 'chip chip-idle'}
                onClick={() => toggle(tag.name)}
              >
                {tag.name}
              </button>
            )
          })}
        </div>
      ) : (
        <p className="fs-14 muted">{t('tags.noTagsHint')}</p>
      )}
      <div className="row gap-s8 row-end">
        <div className="min-0 grow">
          <label className="label">{t('tags.addToAccount')}</label>
          <input
            className="input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('form.tagsPlaceholder')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addDraft()
              }
            }}
          />
        </div>
        <button type="button" className="btn btn-secondary grow-0" onClick={addDraft}>
          {t('tags.add')}
        </button>
      </div>
      {selected.length > 0 ? (
        <p className="fs-12 muted">
          {t('tags.selected')}: {selected.join(', ')}
        </p>
      ) : null}
    </div>
  )
}

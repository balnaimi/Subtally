import { useTranslation } from 'react-i18next'

export function CategoryPicker({
  categories,
  categoryId,
  onCategoryChange,
  addCatOpen,
  onToggleAdd,
  newCatName,
  onNewCatName,
  addCatBusy,
  onAddCategory
}: {
  categories: { id: number; name: string }[]
  categoryId: string
  onCategoryChange: (value: string) => void
  addCatOpen: boolean
  onToggleAdd: () => void
  newCatName: string
  onNewCatName: (value: string) => void
  addCatBusy: boolean
  onAddCategory: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="stack-s12">
      <label className="label" htmlFor="field-category">
        {t('form.category')}
      </label>
      <div className="row gap-s12 row-start">
        <select
          id="field-category"
          className="select min-0 grow"
          value={categoryId}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="">{t('common.none')}</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-secondary grow-0" onClick={onToggleAdd}>
          {t('form.addCategoryHere')}
        </button>
      </div>
      {categories.length === 0 ? <p className="fs-14 muted">{t('form.noCategoriesHint')}</p> : null}
      {addCatOpen ? (
        <div className="card row gap-s12 row-end">
          <div className="min-0 grow">
            <label className="label" htmlFor="field-name">
              {t('categories.name')}
            </label>
            <input
              id="field-name"
              className="input"
              value={newCatName}
              onChange={(e) => onNewCatName(e.target.value)}
              placeholder={t('form.newCategoryPlaceholder')}
            />
          </div>
          <button
            type="button"
            disabled={addCatBusy || !newCatName.trim()}
            className="btn btn-primary"
            onClick={onAddCategory}
          >
            {t('categories.add')}
          </button>
        </div>
      ) : null}
    </div>
  )
}

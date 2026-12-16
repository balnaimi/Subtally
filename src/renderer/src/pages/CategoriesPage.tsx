import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  addCategory,
  countActiveSubscriptionsUncategorized,
  loadCategoriesWithActiveCounts,
  updateCategory,
  type CategoryWithActiveCount
} from '../db/repo'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { deleteCategoryUndoably } from '../lib/undoActions'

export function CategoriesPage({ omitTitle }: { omitTitle?: boolean } = {}) {
  const { t } = useTranslation()
  const [items, setItems] = useState<CategoryWithActiveCount[]>([])
  const [uncategorized, setUncategorized] = useState(0)
  const [name, setName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<CategoryWithActiveCount | null>(null)

  const reload = useCallback(async () => {
    const [cats, uncat] = await Promise.all([
      loadCategoriesWithActiveCounts(),
      countActiveSubscriptionsUncategorized()
    ])
    setItems(cats)
    setUncategorized(uncat)
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await addCategory(name)
    setName('')
    void reload()
  }

  async function confirmDeleteCategory() {
    if (!deleteTarget) return
    await deleteCategoryUndoably(deleteTarget.id, deleteTarget.name)
    setDeleteTarget(null)
    void reload()
  }

  async function handleDelete(c: CategoryWithActiveCount) {
    setDeleteTarget(c)
  }

  return (
    <div className="stack-s32">
      <ConfirmDialog
        open={deleteTarget != null}
        title={t('confirmDialog.deleteTitle')}
        message={t('categories.confirmDelete')}
        variant="danger"
        confirmLabel={t('common.delete')}
        onConfirm={confirmDeleteCategory}
        onCancel={() => setDeleteTarget(null)}
      />
      {omitTitle ? null : <h2 className="fs-20 fw-600">{t('categories.title')}</h2>}

      <section className="stack-s12">
        <div>
          <h3 className="fs-16 fw-600">{t('categories.statsOverview')}</h3>
          <p className="mt-s4 fs-14 leading-relaxed muted">{t('categories.statsOverviewHint')}</p>
        </div>
        <div className="grid-auto gap-s12">
          <div className="card col gap-s4 p-s16">
            <p className="fs-14 fw-500 muted">{t('categories.totalCategories')}</p>
            <p className="fs-30 fw-600 tabular">{items.length}</p>
          </div>
          <div className="card col gap-s4 p-s16">
            <p className="fs-14 fw-500 muted">{t('categories.uncategorizedTitle')}</p>
            <p className="fs-30 fw-600 tabular">{uncategorized}</p>
            <p className="fs-12 muted">{t('categories.uncategorizedHint')}</p>
          </div>
          {items.map((c) => {
            const n = Number(c.activeSubscriptionCount) || 0
            return (
              <div key={c.id} className="card col gap-s4 p-s16">
                <p className="fs-14 fw-500">{c.name}</p>
                <p className="fs-30 fw-600 tabular">{n}</p>
                <p className="fs-12 muted">{t('categories.activeCount', { count: n })}</p>
              </div>
            )
          })}
        </div>
      </section>

      <form onSubmit={handleAdd} className="card row gap-s16 row-wrap row-end">
        <div className="min-0 grow max-w-md">
          <label className="label">{t('categories.name')}</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary full w-auto">
          {t('categories.add')}
        </button>
      </form>

      <div>
        <h3 className="mb-s12 fs-16 fw-600">{t('categories.manageSection')}</h3>
        <ul className="stack-s12">
          {items.map((c) => (
            <CategoryRow key={c.id} c={c} onSaved={reload} onDelete={() => void handleDelete(c)} />
          ))}
        </ul>
      </div>
    </div>
  )
}

function CategoryRow({
  c,
  onSaved,
  onDelete
}: {
  c: CategoryWithActiveCount
  onSaved: () => void
  onDelete: () => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState(c.name)
  const n = Number(c.activeSubscriptionCount) || 0

  useEffect(() => {
    setName(c.name)
  }, [c.id, c.name])

  async function save() {
    await updateCategory(c.id, name)
    onSaved()
  }

  return (
    <li className="card row gap-s12 p-s16 row-wrap">
      <div className="min-0 grow stack-s8">
        <input
          className="input full min-w-s192"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <p className="fs-12 muted">{t('categories.activeCount', { count: n })}</p>
      </div>
      <div className="row row-wrap gap-s8">
        <button type="button" className="btn btn-secondary fs-14" onClick={() => void save()}>
          {t('common.save')}
        </button>
        <button type="button" className="btn btn-danger fs-14" onClick={onDelete}>
          {t('common.delete')}
        </button>
      </div>
    </li>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  addTag,
  countActiveSubscriptionsUntagged,
  loadTagsWithActiveCounts,
  updateTag,
  type TagWithActiveCount
} from '../db/repo'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { deleteTagUndoably } from '../lib/undoActions'

export function TagsPage({ omitTitle }: { omitTitle?: boolean } = {}) {
  const { t } = useTranslation()
  const [items, setItems] = useState<TagWithActiveCount[]>([])
  const [untagged, setUntagged] = useState(0)
  const [name, setName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<TagWithActiveCount | null>(null)

  const reload = useCallback(async () => {
    const [tags, noTags] = await Promise.all([
      loadTagsWithActiveCounts(),
      countActiveSubscriptionsUntagged()
    ])
    setItems(tags)
    setUntagged(noTags)
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await addTag(name)
    setName('')
    void reload()
  }

  async function confirmDeleteTag() {
    if (!deleteTarget) return
    await deleteTagUndoably(deleteTarget.id, deleteTarget.name)
    setDeleteTarget(null)
    void reload()
  }

  return (
    <div className="stack-s32">
      <ConfirmDialog
        open={deleteTarget != null}
        title={t('confirmDialog.deleteTitle')}
        message={t('tags.confirmDelete')}
        variant="danger"
        confirmLabel={t('common.delete')}
        onConfirm={confirmDeleteTag}
        onCancel={() => setDeleteTarget(null)}
      />
      {omitTitle ? null : <h2 className="fs-20 fw-600">{t('tags.title')}</h2>}

      <p className="fs-14 leading-relaxed muted">{t('tags.intro')}</p>

      <section className="stack-s12">
        <div>
          <h3 className="fs-16 fw-600">{t('tags.statsOverview')}</h3>
          <p className="mt-s4 fs-14 leading-relaxed muted">{t('tags.statsOverviewHint')}</p>
        </div>
        <div className="grid-auto gap-s12">
          <div className="card col gap-s4 p-s16">
            <p className="fs-14 fw-500 muted">{t('tags.totalTags')}</p>
            <p className="fs-30 fw-600 tabular">{items.length}</p>
          </div>
          <div className="card col gap-s4 p-s16">
            <p className="fs-14 fw-500 muted">{t('tags.untaggedTitle')}</p>
            <p className="fs-30 fw-600 tabular">{untagged}</p>
            <p className="fs-12 muted">{t('tags.untaggedHint')}</p>
          </div>
          {items.map((tag) => {
            const n = Number(tag.activeSubscriptionCount) || 0
            return (
              <div key={tag.id} className="card col gap-s4 p-s16">
                <p className="fs-14 fw-500">{tag.name}</p>
                <p className="fs-30 fw-600 tabular">{n}</p>
                <p className="fs-12 muted">{t('tags.activeCount', { count: n })}</p>
              </div>
            )
          })}
        </div>
      </section>

      <form onSubmit={handleAdd} className="card row gap-s16 row-wrap row-end">
        <div className="min-0 grow max-w-md">
          <label className="label">{t('tags.name')}</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary full w-auto">
          {t('tags.add')}
        </button>
      </form>

      <div>
        <h3 className="mb-s12 fs-16 fw-600">{t('tags.manageSection')}</h3>
        <ul className="stack-s12">
          {items.map((tag) => (
            <TagRow key={tag.id} tag={tag} onSaved={reload} onDelete={() => setDeleteTarget(tag)} />
          ))}
        </ul>
      </div>
    </div>
  )
}

function TagRow({
  tag,
  onSaved,
  onDelete
}: {
  tag: TagWithActiveCount
  onSaved: () => void
  onDelete: () => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState(tag.name)
  const n = Number(tag.activeSubscriptionCount) || 0

  useEffect(() => {
    setName(tag.name)
  }, [tag.id, tag.name])

  async function save() {
    await updateTag(tag.id, name)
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
        <p className="fs-12 muted">{t('tags.activeCount', { count: n })}</p>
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

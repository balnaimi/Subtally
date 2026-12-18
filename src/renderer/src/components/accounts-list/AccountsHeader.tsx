import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../icons'
import { quickAddPrefillFromText } from '../../lib/quickAdd'
import type { PageTab } from './helpers'

export function AccountsHeader({
  pageTab,
  onSetTab
}: {
  pageTab: PageTab
  onSetTab: (tab: PageTab) => void
}) {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [clipboardBusy, setClipboardBusy] = useState(false)

  async function addFromClipboard() {
    setClipboardBusy(true)
    let target = '/new'
    try {
      const text = await window.api.readClipboard()
      const prefill = quickAddPrefillFromText(text)
      const params = new URLSearchParams()
      if (prefill.title) params.set('title', prefill.title)
      if (prefill.website_url) params.set('website', prefill.website_url)
      if (params.toString()) target = `/new?${params.toString()}`
    } catch {
      /* Fall back to the blank form if the clipboard cannot be read. */
    }
    setClipboardBusy(false)
    nav(target)
  }

  return (
    <>
      <div className="row row-wrap row-start row-between gap-s12">
        <div>
          <h1 className="page-title">{t('accounts.title')}</h1>
          <p className="page-subtitle">{t('accounts.subtitle')}</p>
        </div>
        {pageTab === 'active' ? (
          <div className="row row-wrap gap-s8">
            <Link to="/review" className="btn btn-secondary no-underline">
              {t('review.cta')}
            </Link>
            <Link to="/settings?tab=export" className="btn btn-secondary no-underline">
              {t('accountImport.cta')}
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={clipboardBusy}
              onClick={() => void addFromClipboard()}
            >
              {t('accounts.addFromClipboard')}
            </button>
            <Link to="/new" className="btn btn-primary no-underline">
              <Icon name="plus" size={16} />
              {t('accounts.addCta')}
            </Link>
          </div>
        ) : null}
      </div>

      <div className="row row-wrap gap-s8">
        {(
          [
            ['active', t('accounts.tabActive')] as const,
            ['deleted', t('accounts.tabDeleted')] as const,
            ['trash', t('trash.tab')] as const
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`chip ${pageTab === id ? 'chip-active' : 'chip-idle'}`}
            onClick={() => onSetTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  )
}

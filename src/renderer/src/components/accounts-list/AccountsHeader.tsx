import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../icons'
import type { PageTab } from './helpers'

export function AccountsHeader({
  pageTab,
  onSetTab
}: {
  pageTab: PageTab
  onSetTab: (tab: PageTab) => void
}) {
  const { t } = useTranslation()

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
            ['deleted', t('accounts.tabDeleted')] as const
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

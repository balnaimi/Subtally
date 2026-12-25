import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon, type IconName } from '../icons'
import { useAppVersion } from '../hooks/useAppVersion'

type GuideBlock =
  | { type: 'p'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'steps'; items: string[] }
  | { type: 'note'; text: string }

export const GUIDE_SECTIONS = [
  { id: 'start', icon: 'star' },
  { id: 'home', icon: 'home' },
  { id: 'accounts', icon: 'accounts' },
  { id: 'payments', icon: 'payments' },
  { id: 'review', icon: 'check' },
  { id: 'import', icon: 'download' },
  { id: 'scan', icon: 'search' },
  { id: 'insights', icon: 'insights' },
  { id: 'trash', icon: 'trash' },
  { id: 'backup', icon: 'folder' },
  { id: 'updates', icon: 'download' },
  { id: 'privacy', icon: 'shield' },
  { id: 'settings', icon: 'settings' },
  { id: 'shortcuts', icon: 'help' }
] as const satisfies ReadonlyArray<{ id: string; icon: IconName }>

const QUICK_LINKS: Array<{ to: string; labelKey: string; icon: IconName }> = [
  { to: '/new', labelKey: 'guide.quick.accounts', icon: 'plus' },
  { to: '/settings?tab=export', labelKey: 'guide.quick.import', icon: 'download' },
  { to: '/review', labelKey: 'guide.quick.review', icon: 'check' },
  { to: '/settings?tab=export', labelKey: 'guide.quick.backup', icon: 'folder' }
]

const SUPPORT_DISCUSSIONS = 'https://github.com/balnaimi/Subtally/discussions'
const SUPPORT_ISSUES = 'https://github.com/balnaimi/Subtally/issues'

function blockContent(block: GuideBlock, index: number): ReactNode {
  if (block.type === 'p') {
    return (
      <p key={index} className="fs-14 leading-relaxed">
        {block.text}
      </p>
    )
  }
  if (block.type === 'note') {
    return (
      <p key={index} className="callout-muted fs-14 leading-relaxed">
        {block.text}
      </p>
    )
  }
  if (block.type === 'steps') {
    return (
      <ol key={index} className="guide-steps stack-s4 fs-14 leading-relaxed">
        {block.items.map((item, itemIndex) => (
          <li key={itemIndex}>{item}</li>
        ))}
      </ol>
    )
  }
  return (
    <ul key={index} className="list-disc stack-s4 fs-14 leading-relaxed">
      {block.items.map((item, itemIndex) => (
        <li key={itemIndex}>{item}</li>
      ))}
    </ul>
  )
}

export function UserGuidePage() {
  const { t } = useTranslation()
  const appVersion = useAppVersion()

  const sections = GUIDE_SECTIONS.map((section) => {
    const raw = t(`guide.sections.${section.id}.blocks`, { returnObjects: true }) as unknown
    return {
      ...section,
      title: t(`guide.sections.${section.id}.title`),
      blocks: Array.isArray(raw) ? (raw as GuideBlock[]) : []
    }
  })

  function jumpToSection(id: string) {
    const target = document.getElementById(`guide-${id}`)
    if (!target) return
    target.scrollIntoView?.({ block: 'start' })
    target.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
  }

  return (
    <div className="stack-s16">
      <header className="stack-s8">
        <p className="eyebrow">{t('guide.eyebrow')}</p>
        <h1 className="page-title">{t('guide.title')}</h1>
        <p className="page-subtitle">{t('guide.subtitle')}</p>
        <p className="fs-12 muted">{t('guide.version', { version: appVersion })}</p>
      </header>

      <section className="card stack-s12">
        <div>
          <h2 className="card-title">{t('guide.quickTitle')}</h2>
          <p className="mt-s4 fs-14 muted">{t('guide.quickBody')}</p>
        </div>
        <div className="row row-wrap gap-s8">
          {QUICK_LINKS.map((link) => (
            <Link key={link.labelKey} to={link.to} className="btn btn-secondary no-underline">
              <Icon name={link.icon} size={16} />
              {t(link.labelKey)}
            </Link>
          ))}
        </div>
      </section>

      <div className="guide-layout">
        <nav className="guide-toc" aria-label={t('guide.contents')}>
          <p className="fs-12 fw-700 muted">{t('guide.contents')}</p>
          <ul className="guide-toc-list list-plain">
            {sections.map((section) => (
              <li key={section.id}>
                <button
                  type="button"
                  className="guide-toc-link"
                  onClick={() => jumpToSection(section.id)}
                >
                  <Icon name={section.icon} size={15} />
                  <span>{section.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="guide-content">
          {sections.map((section) => (
            <section
              key={section.id}
              id={`guide-${section.id}`}
              className="card stack-s12 guide-section"
              aria-labelledby={`guide-${section.id}-title`}
            >
              <div className="guide-section-head">
                <span className="guide-section-icon">
                  <Icon name={section.icon} size={18} />
                </span>
                <h2 id={`guide-${section.id}-title`} className="card-title" tabIndex={-1}>
                  {section.title}
                </h2>
              </div>
              {section.blocks.map((block, index) => blockContent(block, index))}
            </section>
          ))}

          <section className="card stack-s12">
            <h2 className="card-title">{t('guide.supportTitle')}</h2>
            <p className="fs-14 leading-relaxed">{t('guide.supportBody')}</p>
            <div className="guide-support-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void window.api.openExternal(SUPPORT_DISCUSSIONS)}
              >
                <Icon name="external" size={16} />
                {t('guide.supportDiscussions')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void window.api.openExternal(SUPPORT_ISSUES)}
              >
                <Icon name="external" size={16} />
                {t('guide.supportIssues')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

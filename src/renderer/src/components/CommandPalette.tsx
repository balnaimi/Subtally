import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { loadSubscriptions } from '../db/repo'
import type { SubscriptionListRow } from '../db/repo'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

type PaletteItem =
  | { kind: 'nav'; id: string; label: string; to: string }
  | { kind: 'sub'; id: number; label: string; to: string }

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const trapRef = useFocusTrap<HTMLDivElement>(open)
  const { t } = useTranslation()
  const nav = useNavigate()
  const [query, setQuery] = useState('')
  const [subs, setSubs] = useState<SubscriptionListRow[]>([])
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const navItems: PaletteItem[] = useMemo(
    () => [
      { kind: 'nav', id: 'home', label: t('nav.home'), to: '/' },
      { kind: 'nav', id: 'accounts', label: t('nav.accounts'), to: '/accounts' },
      { kind: 'nav', id: 'trash', label: t('trash.tab'), to: '/accounts?tab=trash' },
      { kind: 'nav', id: 'review', label: t('review.cta'), to: '/review' },
      { kind: 'nav', id: 'import', label: t('accountImport.cta'), to: '/settings?tab=export' },
      { kind: 'nav', id: 'new', label: t('commandPalette.newAccount'), to: '/new' },
      { kind: 'nav', id: 'payments', label: t('nav.payments'), to: '/payments' },
      { kind: 'nav', id: 'insights', label: t('nav.insights'), to: '/insights' },
      { kind: 'nav', id: 'settings', label: t('nav.settings'), to: '/settings' },
      { kind: 'nav', id: 'guide', label: t('guide.open'), to: '/guide' }
    ],
    [t]
  )

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActive(0)
    loadSubscriptions({ subscriptionStatus: 'active' })
      .then(setSubs)
      .catch(() => setSubs([]))
    const tmr = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => window.clearTimeout(tmr)
  }, [open])

  const q = query.trim().toLowerCase()

  const subItems: PaletteItem[] = useMemo(() => {
    if (!q) return []
    return subs
      .filter((s) => {
        const hay = [
          s.title,
          s.website_url,
          s.account_label,
          s.holder,
          s.notes,
          s.category_name,
          s.tags
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return hay.includes(q)
      })
      .slice(0, 12)
      .map((s) => ({
        kind: 'sub' as const,
        id: s.id,
        label: s.title,
        to: `/sub/${s.id}`
      }))
  }, [subs, q])

  const items = useMemo(() => {
    const filteredNav = q ? navItems.filter((n) => n.label.toLowerCase().includes(q)) : navItems
    return [...filteredNav, ...subItems]
  }, [navItems, subItems, q])

  useEffect(() => {
    setActive(0)
  }, [query])

  const go = useCallback(
    (to: string) => {
      onClose()
      nav(to)
    },
    [nav, onClose]
  )

  if (!open) return null

  return (
    <div className="modal-backdrop row-start pt-viewport" role="presentation" onClick={onClose}>
      <div
        className="modal full max-w-lg overflow-hidden p-s0 sh-lg"
        role="dialog"
        ref={trapRef}
        tabIndex={-1}
        aria-modal="true"
        aria-label={t('commandPalette.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          className="input full r-0 no-border bordered-b bordered bg-none px-s16 py-s12 fs-16"
          placeholder={t('commandPalette.placeholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onClose()
              return
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => Math.min(items.length - 1, i + 1))
              return
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(0, i - 1))
              return
            }
            if (e.key === 'Enter' && items[active]) {
              e.preventDefault()
              go(items[active].to)
            }
          }}
        />
        <ul className="max-h-s288 scroll-y py-s4">
          {items.length === 0 ? (
            <li className="px-s16 py-s12 fs-14 muted">{t('commandPalette.empty')}</li>
          ) : (
            items.map((item, idx) => (
              <li key={`${item.kind}-${item.id}`}>
                <button
                  type="button"
                  className={`row full gap-s8 px-s16 py-s10 start-text fs-14 ${
                    idx === active ? 'bg-primary-soft' : 'bg-surface-2'
                  }`}
                  onMouseEnter={() => setActive(idx)}
                  onClick={() => go(item.to)}
                >
                  <span className="fs-12 upper tracking-wide soft">
                    {item.kind === 'nav'
                      ? t('commandPalette.sectionNav')
                      : t('commandPalette.sectionAccount')}
                  </span>
                  <span className="fw-500">{item.label}</span>
                </button>
              </li>
            ))
          )}
        </ul>
        <p className="bordered-t bordered px-s16 py-s8 fs-12 muted">{t('commandPalette.hint')}</p>
      </div>
    </div>
  )
}

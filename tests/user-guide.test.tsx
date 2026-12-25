// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import en from '../src/shared/locales/en'
import ar from '../src/shared/locales/ar'
import { GUIDE_SECTIONS, UserGuidePage } from '../src/renderer/src/pages/UserGuidePage'
import { ShortcutsHelpDialog } from '../src/renderer/src/components/ShortcutsHelpDialog'
import { useGlobalShortcuts } from '../src/renderer/src/hooks/useGlobalShortcuts'
import { Layout } from '../src/renderer/src/components/Layout'

let db: TestDb

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, shape(item)])
    )
  }
  return typeof value
}

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
})

afterEach(async () => {
  cleanup()
  await setLanguage('en')
  db.close()
})

describe('user guide content', () => {
  it('keeps the English and Arabic guides structurally identical', () => {
    expect(shape(ar.guide)).toEqual(shape(en.guide))
  })

  it('lists every guide section in both locale bundles', () => {
    const ids = GUIDE_SECTIONS.map((section) => section.id).sort()
    expect(Object.keys(en.guide.sections).sort()).toEqual(ids)
    expect(Object.keys(ar.guide.sections).sort()).toEqual(ids)
  })
})

describe('UserGuidePage', () => {
  it('renders the guide, quick links and support actions', async () => {
    const { recorded } = installApi(db)
    renderWithProviders(<UserGuidePage />)

    expect(await screen.findByRole('heading', { level: 1, name: 'User guide' })).toBeTruthy()
    expect(await screen.findByText('Covers Subtally v5.0.0-test')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Start here' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Backups and restore' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Updates' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Add an account' }).getAttribute('href')).toBe('/new')

    fireEvent.click(screen.getByRole('button', { name: 'GitHub Discussions' }))
    expect(recorded.externalUrls).toContain('https://github.com/balnaimi/Subtally/discussions')
  })

  it('renders the Arabic translation when the app language is Arabic', async () => {
    await setLanguage('ar')
    renderWithProviders(<UserGuidePage />)

    expect(await screen.findByRole('heading', { level: 1, name: ar.guide.title })).toBeTruthy()
    expect(screen.getByRole('heading', { name: ar.guide.sections.start.title })).toBeTruthy()
    expect(screen.getByRole('link', { name: ar.guide.quick.accounts }).getAttribute('href')).toBe(
      '/new'
    )
  })

  it('opens the guide from the top bar', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<div>Home content</div>} />
            <Route path="guide" element={<UserGuidePage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    fireEvent.click(await screen.findByRole('link', { name: 'Open user guide (F1)' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'User guide' })).toBeTruthy()
  })
})

describe('keyboard help', () => {
  it('shows the guide shortcut and links to the full guide', () => {
    renderWithProviders(<ShortcutsHelpDialog open onClose={() => {}} />)

    expect(screen.getByText('F1')).toBeTruthy()
    expect(screen.getByText(text('shortcuts.guide'))).toBeTruthy()
    expect(screen.getByRole('link', { name: text('guide.open') }).getAttribute('href')).toBe(
      '/guide'
    )
  })

  it('opens the guide on F1 even from a text field', () => {
    const onGuide = vi.fn()
    function ShortcutHarness() {
      useGlobalShortcuts({
        paletteOpen: false,
        helpOpen: false,
        aboutOpen: false,
        closeChoiceOpen: false,
        onPalette: () => {},
        onNew: () => {},
        onHelp: () => {},
        onGuide,
        onCloseOverlay: () => {}
      })
      return <input aria-label="field" />
    }

    render(<ShortcutHarness />)
    fireEvent.keyDown(screen.getByLabelText('field'), { key: 'F1' })

    expect(onGuide).toHaveBeenCalledTimes(1)
  })
})

/** Render helpers: i18n + router context, matching how the app mounts pages. */
import type { ReactElement } from 'react'
import { render, type RenderResult } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import i18n from '../../src/renderer/src/i18n'

/** Force the UI language before a test renders anything. */
export async function setLanguage(language: 'ar' | 'en'): Promise<void> {
  await i18n.changeLanguage(language)
}

export function renderWithProviders(
  ui: ReactElement,
  options: { route?: string } = {}
): RenderResult {
  return render(<MemoryRouter initialEntries={[options.route ?? '/']}>{ui}</MemoryRouter>)
}

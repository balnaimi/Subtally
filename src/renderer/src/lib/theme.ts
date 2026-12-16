/** Theme preference handling — tri-state, persisted in `localStorage["theme"]`. */

import type { ThemePreference } from '../../../shared/types'

const STORAGE_KEY = 'theme'

export function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function parseThemePreference(raw: string | null | undefined): ThemePreference {
  return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system'
}

/** Resolve a preference to the effective mode. `system` follows the OS. */
export function resolveDark(preference: ThemePreference): boolean {
  if (preference === 'dark') return true
  if (preference === 'light') return false
  return systemPrefersDark()
}

/** Read the saved preference (default `system`). */
export function loadThemePreference(): ThemePreference {
  if (typeof localStorage === 'undefined') return 'system'
  return parseThemePreference(localStorage.getItem(STORAGE_KEY))
}

export function applyThemeMode(preference: ThemePreference): void {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('dark', resolveDark(preference))
}

export function persistThemePreference(preference: ThemePreference): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, preference)
  }
  applyThemeMode(preference)
}

/** React to OS theme changes while the preference is `system`. */
export function watchSystemTheme(onChange: (dark: boolean) => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const handler = (): void => onChange(mq.matches)
  mq.addEventListener('change', handler)
  return () => mq.removeEventListener('change', handler)
}

/**
 * Reads the real English strings from the shipped locale bundle so tests assert
 * against the app's own copy instead of hardcoded duplicates.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const bundlePath = join(process.cwd(), 'src/shared/locales/en.ts')
const bundle = new Function(
  readFileSync(bundlePath, 'utf8').replace(/^export default/m, 'return')
)() as Record<string, unknown>

/** Dotted key lookup, e.g. `text('accounts.searchPlaceholder')`. */
export function text(key: string): string {
  const value = key.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[part]
    return undefined
  }, bundle)
  if (typeof value !== 'string') throw new Error(`Missing English string for "${key}"`)
  return value
}

export { bundle }

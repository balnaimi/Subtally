/**
 * Project guards for Subtally.
 *
 * These tests protect the parts of the rebuild that are easy to regress:
 * stylesheet coverage, the English-first rule, the new visual identity and the
 * package metadata that GitHub and the installers consume.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CSS_PATH, renderedCss } from '../scripts/gen-css.mjs'

const ROOT = process.cwd()
const RENDERER = join(ROOT, 'src/renderer/src')

function walk(dir: string, out: string[] = [], skip = new Set<string>()): string[] {
  for (const entry of readdirSync(dir)) {
    if (skip.has(entry)) continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out, skip)
    else out.push(full)
  }
  return out
}

function classNamesInCss(css: string): Set<string> {
  const defined = new Set<string>()
  for (const m of css.matchAll(/\.(-?[A-Za-z_][A-Za-z0-9_-]*)/g)) defined.add(m[1])
  return defined
}

const HELPER_SHAPE =
  /^(?:(?:min-|max-)?(?:h|w|p|px|py|pt|pb|ps|pe|m|mx|my|mt|mb|ms|me|gap|rowgap|colgap|sq|stack|row|colgap)-(?:s)?\d+[a-z%]*|fs-\d+|r(?:-[a-z0-9]+)+|lg-[a-z0-9-]+)$/

function referencedHelpers(): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>()
  for (const file of walk(RENDERER, [], new Set(['locales']))) {
    if (!/\.tsx?$/.test(file)) continue
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)) {
      const body = (m[1] ?? m[2] ?? m[3] ?? '').replace(/\$\{[^}]*\}/g, ' ')
      for (const token of body.split(/\s+/)) {
        if (!HELPER_SHAPE.test(token)) continue
        if (!found.has(token)) found.set(token, new Set())
        found.get(token).add(file.replace(`${RENDERER}/`, ''))
      }
    }
  }
  return found
}

const css = readFileSync(CSS_PATH, 'utf8')
const defined = classNamesInCss(css)

describe('stylesheet contract', () => {
  it('defines every helper class the renderer references', () => {
    const missing = [...referencedHelpers().entries()]
      .filter(([token]) => !defined.has(token))
      .map(([token, files]) => `${token} (${[...files].join(', ')})`)
      .sort()

    expect(
      missing,
      'These classes are used in components but not defined in global.css.\n' +
        'Run `node scripts/gen-css.mjs` after adding a hand-written rule:'
    ).toEqual([])
  })

  it('keeps the generated helper block in sync with the renderer', () => {
    expect(renderedCss(css)).toBe(css)
  })

  it('keeps the new top-bar shell and drops the old sidebar shell', () => {
    const layout = readFileSync(join(RENDERER, 'components/Layout.tsx'), 'utf8')
    expect(layout).toContain('className="topbar"')
    expect(layout).toContain('brand-lockup')
    expect(layout).not.toContain('sidebar')
    expect(css).not.toMatch(/\.sidebar\s*\{/)
  })

  it('keeps the new Tally palette and removes the old maroon theme', () => {
    expect(css).toContain('--primary: #2e49f5')
    expect(css).toContain('--accent: #c8f451')
    expect(css).not.toContain('#8b153d')
    expect(css).not.toContain('#f7f5f3')
  })

  it('loads the new bundled font families', () => {
    const main = readFileSync(join(RENDERER, 'main.tsx'), 'utf8')
    expect(main).toContain('@fontsource/sora')
    expect(main).toContain('@fontsource/manrope')
    expect(main).toContain('@fontsource/ibm-plex-sans-arabic')
    expect(main).not.toContain('@fontsource/inter')
    expect(main).not.toContain('@fontsource/tajawal')
  })

  it('does not hardcode colours in components', () => {
    const offenders = walk(RENDERER)
      .filter((file) => !file.endsWith('global.css'))
      .filter((file) => /\.tsx?$/.test(file))
      .filter((file) => /#[0-9a-fA-F]{3,8}\b/.test(readFileSync(file, 'utf8')))
      .map((file) => file.replace(`${RENDERER}/`, ''))
    expect(offenders).toEqual([])
  })
})

describe('English-first project', () => {
  const ARABIC = /[\u0600-\u06ff]/
  const TEXT_FILE = /\.(ts|tsx|js|mjs|cjs|json|md|yml|yaml|html|css|txt|cff)$/
  const ALLOWED_ARABIC = new Set(['src/shared/locales/ar.ts', 'site/locales/ar.json'])
  const SKIP = new Set([
    'node_modules',
    '.git',
    '.cache',
    '.npm-cache',
    '.npm-logs',
    '.electron-cache',
    '.home',
    '.upstream',
    '.design',
    '.playwright-browsers',
    'out',
    'dist',
    'release',
    'coverage',
    'package-lock.json'
  ])

  it('keeps Arabic only in the Arabic locale files', () => {
    const offenders = walk(ROOT, [], SKIP)
      .filter((file) => TEXT_FILE.test(file))
      .filter((file) => !file.endsWith('package-lock.json'))
      .filter((file) => {
        const relative = file.replace(`${ROOT}/`, '').replaceAll('\\', '/')
        return relative !== 'package-lock.json' && !ALLOWED_ARABIC.has(relative)
      })
      .filter((file) => ARABIC.test(readFileSync(file, 'utf8')))
      .map((file) => file.replace(`${ROOT}/`, ''))
    expect(offenders).toEqual([])
  })

  it('starts the renderer in English and the main process in English', () => {
    const rendererI18n = readFileSync(join(RENDERER, 'i18n.ts'), 'utf8')
    expect(rendererI18n).toContain("lng: 'en'")
    const mainLocale = readFileSync(join(ROOT, 'src/main/uiLocale.ts'), 'utf8')
    expect(mainLocale).toContain("if (!database) return 'en'")
    const html = readFileSync(join(ROOT, 'src/renderer/index.html'), 'utf8')
    expect(html).toContain('lang="en"')
    expect(html).toContain('dir="ltr"')
  })

  it('ships a complete Arabic landing-page translation file', () => {
    const html = readFileSync(join(ROOT, 'site/index.html'), 'utf8')
    const arabic = JSON.parse(readFileSync(join(ROOT, 'site/locales/ar.json'), 'utf8')) as Record<
      string,
      unknown
    >
    const keys = new Set<string>()
    for (const match of html.matchAll(/data-i18n="([^"]+)"/g)) keys.add(match[1])
    for (const match of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
      for (const pair of match[1].split(',')) {
        const key = pair.split(':')[1]?.trim()
        if (key) keys.add(key)
      }
    }
    const lookup = (key: string): unknown =>
      key.split('.').reduce<unknown>((value, part) => {
        if (value && typeof value === 'object') {
          return (value as Record<string, unknown>)[part]
        }
        return undefined
      }, arabic)
    const missing = [...keys].filter((key) => typeof lookup(key) !== 'string').sort()
    expect(missing).toEqual([])
    expect(html).toContain('lang="en"')
    expect(html).toContain('id="lang-toggle"')
    expect(html).toContain('dir="ltr"')
  })

  it('declares the Subtally package identity and commit identity', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      name: string
      author: string
      repository: { url: string }
    }
    expect(pkg.name).toBe('subtally')
    expect(pkg.author).toContain('bghub@balnaimi.com')
    expect(pkg.repository.url).toContain('github.com/balnaimi/Subtally')
  })

  it('keeps the program licensed under GPL-3.0-or-later', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      license: string
    }
    const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8')) as {
      packages: { '': { license: string } }
    }
    const license = readFileSync(join(ROOT, 'LICENSE'), 'utf8')
    const notice = readFileSync(join(ROOT, 'NOTICE'), 'utf8')

    expect(pkg.license).toBe('GPL-3.0-or-later')
    expect(lock.packages[''].license).toBe('GPL-3.0-or-later')
    expect(license).toContain('GNU GENERAL PUBLIC LICENSE')
    expect(license).toContain('Version 3, 29 June 2007')
    expect(license).not.toContain('Creative Commons')
    expect(notice).toContain('SPDX-License-Identifier: GPL-3.0-or-later')
    expect(notice).toContain('either version 3 of the License, or')
    expect(notice).toContain('GNU General Public License')
  })
})

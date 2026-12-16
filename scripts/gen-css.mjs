#!/usr/bin/env node
/**
 * Regenerates the numeric helper block in `src/renderer/src/styles/global.css`.
 *
 * The stylesheet has a hand-written part (the visual system plus structural
 * helpers) and a generated part between `HELPERS:START` and
 * `HELPERS:END`. Only the generated part is touched here.
 *
 * Why this lives in the repo: the block was originally produced by a throwaway
 * migration script kept outside it. That script only scanned `className=`
 * attributes, so helper classes written in object literals or default parameters
 * (`sq-s20`, `h-s20`, `w-s20`, …) were never emitted, and the elements that used
 * them fell back to the browser's default size — which is how the icons ended up
 * rendering huge. `tests/project-guards.test.ts` fails if any class is missing;
 * this script is how you fix that failure.
 *
 * Usage: node scripts/gen-css.mjs [--check]
 *   --check  exit 1 when the block is out of date instead of rewriting it
 */

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const RENDERER = join(ROOT, 'src/renderer/src')
const CSS_PATH = join(RENDERER, 'styles/global.css')
const START = '/* HELPERS:START */'
const END = '/* HELPERS:END */'

/** Tailwind spacing step → pixels. Kept identical to the migration table. */
const SPACE = {
  0: 0, 0.5: 2, 1: 4, 1.5: 6, 2: 8, 2.5: 10, 3: 12, 3.5: 14,
  4: 16, 5: 20, 6: 24, 7: 28, 8: 32, 9: 36, 10: 40, 11: 44,
  12: 48, 14: 56, 16: 64, 20: 80, 24: 96, 28: 112, 32: 128,
  36: 144, 40: 160, 48: 192, 52: 208, 56: 224, 60: 240, 64: 256,
  72: 288, 80: 320, 96: 384
}

const SPACING_PROPS = {
  gap: '--gap',
  p: 'padding',
  px: 'padding-inline',
  py: 'padding-block',
  pt: 'padding-top',
  pb: 'padding-bottom',
  m: 'margin',
  mx: 'margin-inline',
  my: 'margin-block',
  mt: 'margin-top',
  mb: 'margin-bottom',
  ms: 'margin-inline-start',
  me: 'margin-inline-end'
}

const SIZE_PROPS = {
  w: ['width'],
  h: ['height'],
  sq: ['width', 'height'],
  'min-w': ['min-width'],
  'max-w': ['max-width'],
  'min-h': ['min-height'],
  'max-h': ['max-height']
}

/** Physical/logical corrections applied while mapping Tailwind tokens. */
const LOGICAL_ALIASES = { pl: 'ps', pr: 'pe' }

const SPACING_RE = /^(gap|p|px|py|pt|pb|m|mx|my|mt|mb|ms|me)-s(\d+)$/
const AXIS_GAP_RE = /^(colgap|rowgap)-s(\d+)$/
const FRACTION_RE = /^w-(17|25|33|40|50|60|67|75|80)$/
const SIZE_RE = /^(sq|w|h|min-w|max-w|min-h|max-h)-s(\d+)$/
const STACK_RE = /^stack-s(\d+)$/
const FS_RE = /^fs-(\d+)$/
const FW_RE = /^fw-(\d+)$/

/** Helper classes the numeric grammar does not cover, with their CSS body. */
const EXTRA_CSS = {
  'h-55p': 'height: 55%;',
  'w-55p': 'width: 55%;',
  'pt-viewport': 'padding-top: 12vh;',
  'max-h-88': 'max-height: 22rem;',
  'w-auto': 'width: auto;',
  'r-t-sm':
    'border-top-left-radius: var(--radius-sm); border-top-right-radius: var(--radius-sm);',
  'r-0': 'border-radius: 0;',
  'r-xs': 'border-radius: 6px;',
  'r-sm': 'border-radius: 8px;',
  'r-md': 'border-radius: 10px;',
  'r-lg': 'border-radius: 12px;',
  'r-xl': 'border-radius: 16px;',
  'r-full': 'border-radius: 999px;'
}

/** Tailwind font-size token → pixels, for completeness of the scale. */
const FONT_SIZE = {
  'text-[10px]': 10,
  'text-[11px]': 11,
  'text-[0.7rem]': 11,
  'text-xs': 12,
  'text-sm': 14,
  'text-base': 16,
  'text-lg': 18,
  'text-xl': 20,
  'text-2xl': 24,
  'text-3xl': 30
}

const RADIUS = {
  'rounded-none': 'r-0',
  'rounded-sm': 'r-xs',
  rounded: 'r-xs',
  'rounded-md': 'r-sm',
  'rounded-lg': 'r-md',
  'rounded-xl': 'r-lg',
  'rounded-2xl': 'r-xl',
  'rounded-full': 'r-full',
  'rounded-t-md': 'r-t-sm'
}

/** The CSS body for a helper class, or null when the name is not a helper. */
export function helperCss(cls) {
  let m = SPACING_RE.exec(cls)
  if (m) {
    const [, prop, px] = m
    if (prop === 'gap') return `--gap: ${px}px;`
    if (prop === 'p') return `padding: ${px}px;`
    return `${SPACING_PROPS[prop]}: ${px}px;`
  }
  m = STACK_RE.exec(cls)
  if (m) return `--stack: ${m[1]}px;`
  m = SIZE_RE.exec(cls)
  if (m) return SIZE_PROPS[m[1]].map((p) => `${p}: ${m[2]}px;`).join(' ')
  m = AXIS_GAP_RE.exec(cls)
  if (m) return `${m[1] === 'colgap' ? 'column-gap' : 'row-gap'}: ${m[2]}px;`
  m = FRACTION_RE.exec(cls)
  if (m) return `width: ${m[1]}%;`
  m = FS_RE.exec(cls)
  if (m) return `font-size: ${m[1]}px;`
  m = FW_RE.exec(cls)
  if (m) return `font-weight: ${m[1]};`
  return EXTRA_CSS[cls] ?? null
}

/** Every token this app's own code could turn into a class, mapped to a class. */
export function tokenToClass(token) {
  const bare = token.startsWith('!') ? token.slice(1) : token
  if (FONT_SIZE[bare]) return `fs-${FONT_SIZE[bare]}`
  if (RADIUS[bare]) return RADIUS[bare]

  let m = /^gap-([xy])-([0-9.]+)$/.exec(bare)
  if (m && m[2] in SPACE) return `${m[1] === 'x' ? 'colgap' : 'rowgap'}-s${SPACE[m[2]]}`

  m = /^(gap|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ms|me)-([0-9.]+)$/.exec(bare)
  if (m && m[2] in SPACE) {
    const prop = LOGICAL_ALIASES[m[1]] ?? m[1]
    return `${prop}-s${SPACE[m[2]]}`
  }

  m = /^(w|h|size|min-w|max-w|min-h|max-h)-([0-9.]+)$/.exec(bare)
  if (m && m[2] in SPACE) {
    const name = m[1] === 'size' ? 'sq' : m[1]
    return `${name}-s${SPACE[m[2]]}`
  }
  return null
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.tsx?$/.test(entry)) out.push(full)
  }
  return out
}

const LITERAL_RE = /'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g

/** Every string literal in the renderer, so no class can hide in an object. */
export function usedClasses() {
  const used = new Set()
  for (const file of walk(RENDERER)) {
    if (file.includes('locales')) continue
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(LITERAL_RE)) {
      const body = (m[1] ?? m[2] ?? m[3] ?? '').replace(/\$\{[^}]*\}/g, ' ')
      for (const token of body.split(/\s+/)) {
        if (token) used.add(token)
      }
    }
  }
  return used
}

export function classesDefinedOutsideBlock(css) {
  const outside = css.slice(0, css.indexOf(START))
  const names = new Set()
  for (const m of outside.matchAll(/\.(-?[A-Za-z_][A-Za-z0-9_-]*)/g)) names.add(m[1])
  return names
}

export function buildBlock(used) {
  const sections = {
    'Spacing (gap / padding / margin)': [],
    'Vertical stacks (space-y-*)': [],
    'Sizing (width / height)': [],
    'Typography (font size / weight)': [],
    Radii: [],
    Other: []
  }

  for (const cls of [...used].sort()) {
    const body = helperCss(cls)
    if (!body) continue
    let rule = `.${cls} {\n  ${body}\n}`
    if (SPACING_RE.test(cls) && cls.startsWith('gap-')) {
      rule = `.${cls} {\n  ${body}\n  gap: ${cls.split('-s')[1]}px;\n}`
    }
    const stack = STACK_RE.exec(cls)
    if (stack) {
      rule = `.${cls} {\n  ${body}\n}\n\n.${cls} > * + * {\n  margin-top: ${stack[1]}px;\n}`
    }

    if (STACK_RE.test(cls)) sections['Vertical stacks (space-y-*)'].push(rule)
    else if (SPACING_RE.test(cls)) sections['Spacing (gap / padding / margin)'].push(rule)
    else if (SIZE_RE.test(cls)) sections['Sizing (width / height)'].push(rule)
    else if (FS_RE.test(cls) || FW_RE.test(cls))
      sections['Typography (font size / weight)'].push(rule)
    else if (cls.startsWith('r-')) sections.Radii.push(rule)
    else sections.Other.push(rule)
  }

  const out = []
  for (const [title, rules] of Object.entries(sections)) {
    if (rules.length === 0) continue
    out.push(`/* --- ${title} --- */`)
    out.push(rules.join('\n\n'))
    out.push('')
  }
  return `${out.join('\n').trim()}\n`
}

function main() {
  const check = process.argv.includes('--check')
  const css = readFileSync(CSS_PATH, 'utf8')
  const start = css.indexOf(START)
  const end = css.indexOf(END)
  if (start === -1 || end === -1) {
    console.error(`global.css is missing the ${START} / ${END} markers`)
    process.exit(1)
  }

  // Skip what the hand-written part already defines: the block only adds what is
  // genuinely missing, so the stylesheet never carries two rules for one class.
  const needed = neededClasses(css)
  const next = renderedCss(css)

  if (check) {
    if (next !== css) {
      console.error(
        'The generated helper block is out of date. Run: node scripts/gen-css.mjs'
      )
      process.exit(1)
    }
    console.log(`Helper block is up to date (${needed.size} classes).`)
    return
  }

  writeFileSync(CSS_PATH, next)
  console.log(
    `Generated ${needed.size} helper classes into ${relative(ROOT, CSS_PATH)}`
  )
}

/** Classes the generator would emit for the current tree. */
export function neededClasses(css) {
  const already = classesDefinedOutsideBlock(css)
  const needed = new Set()
  for (const token of usedClasses()) {
    if (helperCss(token) && !already.has(token)) needed.add(token)
  }
  return needed
}

/** The full stylesheet with a freshly generated helper block. */
export function renderedCss(css) {
  const start = css.indexOf(START)
  const end = css.indexOf(END)
  const block = buildBlock(neededClasses(css))
  return `${css.slice(0, start + START.length)}\n${block}${css.slice(end)}`
}

export { CSS_PATH, END, START }

// Only run when executed directly, not when imported by a test.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}

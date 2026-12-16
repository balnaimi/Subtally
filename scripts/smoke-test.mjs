#!/usr/bin/env node
/**
 * Boots the packaged app against a throwaway profile and checks the database it
 * creates.
 *
 * Unit tests run against an in-memory database through the real migration code,
 * but nothing verified that the *packaged* build actually starts, loads its
 * native module and lays the database out correctly on disk. That is the gap
 * that lets a broken build ship: `npm run package:linux` can succeed while the
 * app fails on first launch.
 *
 * Usage: node scripts/smoke-test.mjs [--dir release/linux-unpacked]
 *
 * Exit codes: 0 = pass (or skipped: no display), 1 = the app started but its
 * database is wrong.
 */

import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// Read the expected version from the source of truth instead of hardcoding it,
// so a migration bump cannot leave this check asserting an old schema.
const EXPECTED_SCHEMA = Number(
  /CURRENT_SCHEMA_VERSION\s*=\s*(\d+)/.exec(
    readFileSync(join(ROOT, 'src/main/migrations.ts'), 'utf8')
  )?.[1]
)
const dirArg = process.argv.indexOf('--dir')
const APP_DIR = join(ROOT, dirArg === -1 ? 'release/linux-unpacked' : process.argv[dirArg + 1])

const binary = join(APP_DIR, 'subtally')
if (!existsSync(binary)) {
  console.error(`smoke: no packaged app at ${binary} — run \`npm run package:linux\` first`)
  process.exit(1)
}

const profile = mkdtempSync(join(tmpdir(), 'subtally-smoke-'))
const dbPath = join(profile, 'subtally.db')

/** Run the packaged Electron binary as plain Node, so the ABI matches its module. */
function runInApp(code) {
  return execFileSync(binary, ['-e', code], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    encoding: 'utf8'
  }).trim()
}

function launch() {
  const args = ['--no-sandbox', `--user-data-dir=${profile}`]
  // A headless runner has no X display; xvfb-run supplies one when present.
  if (process.env.DISPLAY) {
    execFileSync(binary, args, { stdio: 'ignore', timeout: 40_000 })
  } else {
    try {
      execFileSync('xvfb-run', ['-a', binary, ...args], { stdio: 'ignore', timeout: 60_000 })
    } catch (e) {
      if (e?.code === 'ENOENT') throw new Error('no-display', { cause: e })
      // A non-zero exit is expected: we kill the app rather than close it.
    }
  }
}

console.log(`smoke: launching ${binary}`)
try {
  launch()
} catch (e) {
  if (e instanceof Error && e.message === 'no-display') {
    console.warn('smoke: skipped — this runner has no display and no xvfb-run')
    rmSync(profile, { recursive: true, force: true })
    process.exit(0)
  }
  // The app may have been killed after writing its database; that is fine.
}

if (!existsSync(dbPath)) {
  console.error(`smoke: the app did not create ${dbPath}`)
  rmSync(profile, { recursive: true, force: true })
  process.exit(1)
}

const report = runInApp(`
const D = require('better-sqlite3')
const db = new D(${JSON.stringify(dbPath)})
const one = (sql) => Object.values(db.prepare(sql).get())[0]
const schema = one('SELECT version FROM schema_version LIMIT 1')
const tables = one("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
const indexes = one("SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND name LIKE 'idx_%'")
const fts = one("SELECT COUNT(*) FROM sqlite_master WHERE name='subscriptions_fts'")
const triggers = one("SELECT COUNT(*) FROM sqlite_master WHERE type='trigger' AND name LIKE 'subscriptions_fts_%'")
db.prepare("INSERT INTO subscriptions (title, notes, billing_model, amount_original, currency_code, created_at, updated_at) VALUES ('Smoke','Café note','recurring',1,'QAR',datetime('now'),datetime('now'))").run()
const search = (t) => db.prepare('SELECT COUNT(*) AS c FROM subscriptions WHERE id IN (SELECT rowid FROM subscriptions_fts WHERE subscriptions_fts MATCH ?)').get('"' + t + '"').c
const byTitle = search('Smoke')
const byNote = search('Café')
db.prepare("UPDATE subscriptions SET title='Renamed' WHERE title='Smoke'").run()
const afterUpdate = search('Renamed')
const stale = search('Smoke')
db.prepare("DELETE FROM subscriptions WHERE title='Renamed'").run()
const afterDelete = search('Renamed')
db.close()
console.log(JSON.stringify({ schema, tables, indexes, fts, triggers, byTitle, byNote, afterUpdate, stale, afterDelete }))
`)

const r = JSON.parse(report)
rmSync(profile, { recursive: true, force: true })

const failures = []
if (r.schema !== EXPECTED_SCHEMA) failures.push(`schema ${r.schema} != ${EXPECTED_SCHEMA}`)
if (r.fts !== 1) failures.push('the search index was not created')
if (r.triggers !== 3) failures.push(`expected 3 index triggers, found ${r.triggers}`)
if (r.indexes < 10) failures.push(`only ${r.indexes} indexes`)
if (r.byTitle !== 1) failures.push('search does not find an inserted row')
if (r.byNote !== 1) failures.push('search does not match non-ASCII text')
if (r.afterUpdate !== 1 || r.stale !== 0) failures.push('the index went stale after an update')
if (r.afterDelete !== 0) failures.push('the index kept a deleted row')

console.log(
  `smoke: schema ${r.schema} | ${r.tables} tables | ${r.indexes} indexes | index+triggers ok | search add/update/delete ok`
)
if (failures.length > 0) {
  console.error(`smoke: FAILED — ${failures.join('; ')}`)
  process.exit(1)
}
console.log('smoke: PASS')

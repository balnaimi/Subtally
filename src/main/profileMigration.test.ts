import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { migrateLegacyProfile } from './profileMigration'

let root = ''
let appData = ''
let userData = ''

function writeLegacyProfile(name: string, files: Record<string, string>): void {
  const dir = path.join(appData, name)
  fs.mkdirSync(dir, { recursive: true })
  for (const [file, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, file), content)
  }
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'subtally-profile-'))
  appData = path.join(root, 'appData')
  userData = path.join(root, 'appData', 'Subtally')
  fs.mkdirSync(appData, { recursive: true })
})

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true })
})

describe('legacy profile migration', () => {
  it('copies the old database and its SQLite sidecars once', () => {
    writeLegacyProfile('Ishtarkati', {
      'ishtarkati.db': 'main-db',
      'ishtarkati.db-wal': 'wal',
      'ishtarkati.db-shm': 'shm'
    })

    const result = migrateLegacyProfile(appData, userData)

    expect(result.migratedFrom).toBe(path.join(appData, 'Ishtarkati'))
    expect(fs.readFileSync(path.join(userData, 'subtally.db'), 'utf8')).toBe('main-db')
    expect(fs.readFileSync(path.join(userData, 'subtally.db-wal'), 'utf8')).toBe('wal')
    expect(fs.readFileSync(path.join(userData, 'subtally.db-shm'), 'utf8')).toBe('shm')
    expect(fs.existsSync(path.join(appData, 'Ishtarkati', 'ishtarkati.db'))).toBe(true)
  })

  it('finds the lowercase profile name used by older Linux builds', () => {
    writeLegacyProfile('ishtarkati', { 'ishtarkati.db': 'lowercase-db' })
    const result = migrateLegacyProfile(appData, userData)
    expect(result.migratedFrom).toBe(path.join(appData, 'ishtarkati'))
    expect(fs.readFileSync(path.join(userData, 'subtally.db'), 'utf8')).toBe('lowercase-db')
  })

  it('never overwrites an existing Subtally database', () => {
    writeLegacyProfile('Ishtarkati', { 'ishtarkati.db': 'old-db' })
    fs.mkdirSync(userData, { recursive: true })
    fs.writeFileSync(path.join(userData, 'subtally.db'), 'current-db')
    expect(migrateLegacyProfile(appData, userData).migratedFrom).toBeNull()
    expect(fs.readFileSync(path.join(userData, 'subtally.db'), 'utf8')).toBe('current-db')
  })

  it('returns cleanly when there is no legacy profile', () => {
    expect(migrateLegacyProfile(appData, userData).migratedFrom).toBeNull()
  })
})

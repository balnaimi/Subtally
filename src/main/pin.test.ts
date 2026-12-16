import { describe, expect, it } from 'vitest'
import {
  MAX_PIN_ATTEMPTS,
  MIN_PIN_LENGTH,
  PIN_LOCKOUT_MS,
  PinAttemptLimiter,
  hashPin,
  isPinLongEnough,
  pinIsChangeAuthorised,
  verifyPinScrypt
} from './pin'
import { PIN_ENABLED_KEY, PIN_HASH_KEY, PIN_SALT_KEY } from '../shared/settingsKeys'
import { createTestDb } from '../../tests/harness/db'

/** The old `index.ts` held this logic inline and was excluded from coverage. */
describe('PIN hashing', () => {
  it('accepts the PIN it hashed and rejects anything else', () => {
    const { salt, hash } = hashPin('123456')
    expect(verifyPinScrypt('123456', salt, hash)).toBe(true)
    expect(verifyPinScrypt('123457', salt, hash)).toBe(false)
    expect(verifyPinScrypt('', salt, hash)).toBe(false)
  })

  it('never stores the PIN itself', () => {
    const { salt, hash } = hashPin('987654')
    expect(salt).not.toContain('987654')
    expect(hash).not.toContain('987654')
    expect(hash).toHaveLength(128)
  })

  it('salts each PIN separately, so equal PINs hash differently', () => {
    const a = hashPin('123456')
    const b = hashPin('123456')
    expect(a.salt).not.toBe(b.salt)
    expect(a.hash).not.toBe(b.hash)
  })

  it('treats malformed stored values as a mismatch instead of throwing', () => {
    expect(verifyPinScrypt('123456', 'not-hex', 'not-hex')).toBe(false)
    expect(verifyPinScrypt('123456', '', '')).toBe(false)
  })

  it('requires the minimum length', () => {
    expect(isPinLongEnough('12345')).toBe(false)
    expect(isPinLongEnough('1'.repeat(MIN_PIN_LENGTH))).toBe(true)
    expect(isPinLongEnough(undefined)).toBe(false)
    expect(isPinLongEnough(123456 as unknown)).toBe(false)
  })
})

describe('PIN change authorisation', () => {
  it('is open while no PIN is configured', () => {
    const db = createTestDb()
    expect(pinIsChangeAuthorised(db)).toBe(true)
    expect(pinIsChangeAuthorised(db, 'anything')).toBe(true)
    db.close()
  })

  it('requires the current PIN once one exists', () => {
    const db = createTestDb()
    const { salt, hash } = hashPin('123456')
    db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run(PIN_SALT_KEY, salt)
    db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run(PIN_HASH_KEY, hash)
    db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run(PIN_ENABLED_KEY, '1')

    expect(pinIsChangeAuthorised(db, '123456')).toBe(true)
    expect(pinIsChangeAuthorised(db, '000000')).toBe(false)
    // Omitting the current PIN must not be a way to change it.
    expect(pinIsChangeAuthorised(db)).toBe(false)
    db.close()
  })
})

describe('PIN attempt limiter', () => {
  it('locks the verifier after too many wrong attempts', () => {
    const limiter = new PinAttemptLimiter()
    const now = 1_000_000
    for (let i = 0; i < MAX_PIN_ATTEMPTS - 1; i += 1) {
      expect(limiter.record(false, now)).toBe(false)
      expect(limiter.isLocked(now)).toBe(false)
    }
    limiter.record(false, now)
    expect(limiter.isLocked(now)).toBe(true)
    expect(limiter.lockedForMs(now)).toBe(PIN_LOCKOUT_MS)
  })

  it('refuses a correct PIN while locked, then accepts it once the lockout ends', () => {
    const limiter = new PinAttemptLimiter()
    const now = 5_000
    for (let i = 0; i < MAX_PIN_ATTEMPTS; i += 1) limiter.record(false, now)

    // Knowing the PIN must not help during the lockout.
    expect(limiter.record(true, now + 1)).toBe(false)
    expect(limiter.record(true, now + PIN_LOCKOUT_MS - 1)).toBe(false)
    expect(limiter.record(true, now + PIN_LOCKOUT_MS)).toBe(true)
  })

  it('forgets earlier failures after a success', () => {
    const limiter = new PinAttemptLimiter()
    const now = 42
    for (let i = 0; i < MAX_PIN_ATTEMPTS - 1; i += 1) limiter.record(false, now)
    expect(limiter.record(true, now)).toBe(true)
    // The counter restarted, so one more failure must not lock it.
    expect(limiter.record(false, now)).toBe(false)
    expect(limiter.isLocked(now)).toBe(false)
  })
})

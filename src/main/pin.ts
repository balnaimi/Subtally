/**
 * The app-lock PIN: hashing, verification, change authorisation and the
 * brute-force lockout.
 *
 * This was the only security-relevant code in `index.ts`, and `index.ts` is
 * excluded from coverage because it boots Electron — so the PIN rules were
 * shipped untested. Nothing here touches Electron, so it can be tested directly.
 */

import crypto from 'node:crypto'
import type Database from 'better-sqlite3'
import { dbGetSetting } from './settings'
import { PIN_HASH_KEY, PIN_SALT_KEY } from '../shared/settingsKeys'

/** Shortest accepted PIN. */
export const MIN_PIN_LENGTH = 6

/** Wrong attempts before the verifier stops answering. */
export const MAX_PIN_ATTEMPTS = 5

/** How long the verifier stays closed after too many wrong attempts. */
export const PIN_LOCKOUT_MS = 60_000

const SALT_BYTES = 16
const KEY_LENGTH = 64

export function hashPin(pin: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex')
  const hash = crypto.scryptSync(pin, salt, KEY_LENGTH).toString('hex')
  return { salt, hash }
}

/** Constant-time comparison, so a wrong PIN cannot be narrowed down by timing. */
export function verifyPinScrypt(pin: string, saltHex: string, hashHex: string): boolean {
  try {
    const got = crypto.scryptSync(pin, saltHex, KEY_LENGTH).toString('hex')
    const a = Buffer.from(got, 'hex')
    const b = Buffer.from(hashHex, 'hex')
    if (a.length === 0 || a.length !== b.length) return false
    return crypto.timingSafeEqual(a, b)
  } catch {
    return false
  }
}

export function isPinLongEnough(pin: unknown): pin is string {
  return typeof pin === 'string' && pin.length >= MIN_PIN_LENGTH
}

/** True when the stored PIN is the one supplied (or when there is no PIN yet). */
export function pinIsChangeAuthorised(
  database: Database.Database,
  currentPin?: string
): boolean {
  const salt = dbGetSetting(database, PIN_SALT_KEY)
  const hash = dbGetSetting(database, PIN_HASH_KEY)
  if (!salt || !hash) return true
  if (typeof currentPin !== 'string') return false
  return verifyPinScrypt(currentPin, salt, hash)
}

/**
 * Brute-force throttle for the PIN verifier, which is reachable over IPC.
 *
 * Deliberately in-memory: the lockout is about a person (or script) sitting at
 * this machine, and restarting the app to clear it also requires the machine.
 */
export class PinAttemptLimiter {
  private failures = 0
  private lockedUntil = 0

  /** Milliseconds left in the current lockout, 0 when the verifier is open. */
  lockedForMs(now: number = Date.now()): number {
    return Math.max(0, this.lockedUntil - now)
  }

  isLocked(now: number = Date.now()): boolean {
    return this.lockedForMs(now) > 0
  }

  /** Records the outcome of one attempt and returns whether it was accepted. */
  record(success: boolean, now: number = Date.now()): boolean {
    if (this.isLocked(now)) return false
    if (success) {
      this.failures = 0
      this.lockedUntil = 0
      return true
    }
    this.failures += 1
    if (this.failures >= MAX_PIN_ATTEMPTS) {
      this.lockedUntil = now + PIN_LOCKOUT_MS
      this.failures = 0
    }
    return false
  }
}

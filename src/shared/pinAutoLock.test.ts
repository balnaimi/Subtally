import { describe, expect, it } from 'vitest'
import { normalizePinAutoLockMinutes } from './pinAutoLock'

describe('normalizePinAutoLockMinutes', () => {
  it('accepts the supported idle windows', () => {
    for (const value of ['0', '1', '5', '15', '30', '60']) {
      expect(normalizePinAutoLockMinutes(value)).toBe(Number(value))
    }
  })

  it('falls back to off for unsupported or malformed values', () => {
    for (const value of [null, undefined, '', 'abc', '2', '-5', '15.5']) {
      expect(normalizePinAutoLockMinutes(value)).toBe(0)
    }
  })
})

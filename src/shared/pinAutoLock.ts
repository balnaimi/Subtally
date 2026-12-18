/** Supported idle-lock windows, in minutes. Zero means disabled. */
export const PIN_AUTO_LOCK_OPTIONS = [0, 1, 5, 15, 30, 60] as const

export type PinAutoLockMinutes = (typeof PIN_AUTO_LOCK_OPTIONS)[number]

/** Unknown or malformed stored values fall back to "off". */
export function normalizePinAutoLockMinutes(raw: string | null | undefined): PinAutoLockMinutes {
  const value = (raw ?? '').trim()
  if (!/^\d+$/.test(value)) return 0
  const parsed = Number(value)
  return (PIN_AUTO_LOCK_OPTIONS as readonly number[]).includes(parsed)
    ? (parsed as PinAutoLockMinutes)
    : 0
}

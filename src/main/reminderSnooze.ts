/**
 * Reminder snooze.
 *
 * Linux notifications cannot carry action buttons through Electron, so the
 * "later" half of the usual notification actions lives here as a plain setting:
 * reminders stay quiet until a calendar day passes.
 *
 * Pure so it can be tested without Electron. The renderer computes the target day
 * with `localIsoDateInDays` from `src/shared/date`.
 */

/**
 * The stored value is the last local calendar day to stay quiet, inclusive.
 * Anything malformed, empty or already past means "not snoozed" — a corrupt
 * setting must never silence reminders forever.
 */
export function isReminderSnoozed(snoozeUntil: string | null | undefined, today: string): boolean {
  const raw = (snoozeUntil ?? '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false
  return today <= raw
}

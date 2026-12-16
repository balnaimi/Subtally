/**
 * Local-calendar date helpers shared by the main process and the renderer.
 *
 * Dates stored in the database are calendar days (`YYYY-MM-DD`). Deriving
 * "today" from `toISOString()` returns the **UTC** day, which is wrong for the
 * app's primary timezone (UTC+3) between 00:00 and 03:00 local time — due-date
 * reminders, attention lists and tray counts all shifted by one day. Always use
 * these helpers instead.
 */

/** Local calendar day of `date` (default: now) as `YYYY-MM-DD`. */
export function toLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** `date` shifted by `days` using local calendar arithmetic. */
export function addLocalDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** Local day `days` from today, as `YYYY-MM-DD`. */
export function localIsoDateInDays(days: number): string {
  return toLocalIsoDate(addLocalDays(new Date(), days))
}

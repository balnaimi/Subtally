import { describe, expect, it } from 'vitest'
import { isReminderSnoozed } from './reminderSnooze'

const TODAY = '2026-06-10'

describe('isReminderSnoozed', () => {
  it('is quiet on the chosen day and every day before it', () => {
    expect(isReminderSnoozed('2026-06-10', TODAY)).toBe(true)
    expect(isReminderSnoozed('2026-06-17', TODAY)).toBe(true)
  })

  it('starts reminding again the day after the snooze ends', () => {
    expect(isReminderSnoozed('2026-06-09', TODAY)).toBe(false)
    expect(isReminderSnoozed(TODAY, '2026-06-11')).toBe(false)
  })

  it('treats missing, empty and malformed values as not snoozed', () => {
    for (const value of [null, undefined, '', '   ', 'tomorrow', '2026-6-1', '2026-06-10T00:00:00Z']) {
      expect(isReminderSnoozed(value, TODAY)).toBe(false)
    }
  })
})

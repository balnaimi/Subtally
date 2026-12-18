// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestDb, installApi, setLanguage, text, type TestDb } from './harness'
import i18n from '../src/renderer/src/i18n'
import { runDesktopReminders } from '../src/renderer/src/lib/desktopReminders'
import { localIsoDateInDays } from '../src/shared/date'

let db: TestDb
let api: ReturnType<typeof installApi>

function seedTrial(): void {
  db.prepare(
    `INSERT INTO subscriptions
       (title, billing_model, amount_original, currency_code, account_label,
        trial_ends_on, created_at, updated_at)
     VALUES ('GitHub Trial', 'free_account', 0, 'QAR', 'me@example.com', ?, datetime('now'), datetime('now'))`
  ).run(localIsoDateInDays(2))
  db.prepare(
    "INSERT OR REPLACE INTO settings (key, value) VALUES ('reminders_enabled', '1'), ('primary_currency', 'QAR')"
  ).run()
}

beforeEach(async () => {
  db = createTestDb()
  api = installApi(db)
  await setLanguage('en')
  localStorage.clear()
})

afterEach(async () => {
  await new Promise((resolve) => setTimeout(resolve, 0))
  db.close()
  localStorage.clear()
})

describe('desktop trial reminders', () => {
  it('notifies once a day and opens the trial list when clicked', async () => {
    seedTrial()

    await runDesktopReminders(i18n.t.bind(i18n))

    expect(api.recorded.notifications).toHaveLength(1)
    expect(api.recorded.notifications[0]?.title).toBe(text('notify.trialTitle'))
    expect(api.recorded.notifications[0]?.body).toContain('GitHub Trial')
    expect(api.recorded.notifications[0]?.route).toBe('/')

    await runDesktopReminders(i18n.t.bind(i18n))
    expect(api.recorded.notifications).toHaveLength(1)
  })

  it('stays quiet while reminders are snoozed', async () => {
    seedTrial()
    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('reminder_snooze_until', ?)"
    ).run(localIsoDateInDays(3))

    await runDesktopReminders(i18n.t.bind(i18n))

    expect(api.recorded.notifications).toHaveLength(0)
  })
})

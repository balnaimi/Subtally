import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getSetting, setSetting } from '../../db/repo'
import { localIsoDateInDays, toLocalIsoDate } from '../../../../shared/date'
import { formatDate } from '../../lib/format'
import { REMINDER_SNOOZE_UNTIL_KEY } from '../../lib/settingsKeys'

export type RemindersSectionProps = {
  remindersOn: boolean
  setRemindersOn: (on: boolean) => void
  reminderDays: string
  setReminderDays: (days: string) => void
  reminderWeekly: boolean
  setReminderWeekly: (on: boolean) => void
  reminderMonthly: boolean
  setReminderMonthly: (on: boolean) => void
}

export function RemindersSection({
  remindersOn,
  setRemindersOn,
  reminderDays,
  setReminderDays,
  reminderWeekly,
  setReminderWeekly,
  reminderMonthly,
  setReminderMonthly
}: RemindersSectionProps) {
  const { t, i18n } = useTranslation()
  const [snoozeUntil, setSnoozeUntil] = useState<string | null>(null)

  useEffect(() => {
    void getSetting(REMINDER_SNOOZE_UNTIL_KEY).then((value) => setSnoozeUntil(value))
  }, [])

  const snoozedToday = snoozeUntil !== null && toLocalIsoDate() <= snoozeUntil

  async function applySnooze(days: number | null) {
    // `null` resumes immediately; a number quietens through that many days.
    const next = days === null ? '' : localIsoDateInDays(days)
    await setSetting(REMINDER_SNOOZE_UNTIL_KEY, next)
    setSnoozeUntil(next || null)
  }

  async function setRemindersEnabled(on: boolean) {
    await setSetting('reminders_enabled', on ? '1' : '0')
    setRemindersOn(on)
  }

  async function persistReminderDays(raw: string) {
    const n = Math.max(1, Math.min(90, parseInt(raw, 10) || 7))
    await setSetting('reminder_due_days', String(n))
    setReminderDays(String(n))
  }

  async function setWeeklyDigest(on: boolean) {
    await setSetting('reminder_weekly_enabled', on ? '1' : '0')
    setReminderWeekly(on)
  }

  async function setMonthlyDigest(on: boolean) {
    await setSetting('reminder_monthly_enabled', on ? '1' : '0')
    setReminderMonthly(on)
  }

  async function testNotify() {
    await window.api.showNotification({
      title: t('notify.digestTitle'),
      body: [
        t('settings.testNotifyBody'),
        '',
        '• Netflix: 45 USD — ≈ 164.00 QAR',
        '• Spotify (family): 26 QAR'
      ].join('\n'),
      // Clicking it must behave like a real reminder, so the test is meaningful.
      route: '/accounts?status=dueSoon'
    })
  }

  return (
    <section className="card stack-s12">
      <h3 className="fs-16 fw-600">{t('settings.reminders')}</h3>
      <p className="fs-14 muted">{t('settings.remindersHint')}</p>
      <label className="row cursor-pointer gap-s10 fs-14">
        <input
          type="checkbox"
          className="sq-s16 r-xs bordered tone-success"
          checked={remindersOn}
          onChange={(e) => void setRemindersEnabled(e.target.checked)}
        />
        {t('settings.remindersEnable')}
      </label>
      <div>
        <label className="label" htmlFor="reminder-days">
          {t('settings.reminderDaysLabel')}
        </label>
        <input
          id="reminder-days"
          type="number"
          min={1}
          max={90}
          className="input mt-s4 max-w-s128"
          value={reminderDays}
          onChange={(e) => setReminderDays(e.target.value)}
          onBlur={() => void persistReminderDays(reminderDays)}
        />
        <p className="mt-s4 fs-12 muted">{t('settings.reminderDaysHint')}</p>
      </div>
      <p className="fs-12 fw-500">{t('settings.reminderDigestSchedTitle')}</p>
      <label className="row cursor-pointer gap-s10 fs-14">
        <input
          type="checkbox"
          className="sq-s16 r-xs bordered tone-success"
          checked={reminderWeekly}
          onChange={(e) => void setWeeklyDigest(e.target.checked)}
          disabled={!remindersOn}
        />
        {t('settings.reminderWeekly')}
      </label>
      <label className="row cursor-pointer gap-s10 fs-14">
        <input
          type="checkbox"
          className="sq-s16 r-xs bordered tone-success"
          checked={reminderMonthly}
          onChange={(e) => void setMonthlyDigest(e.target.checked)}
          disabled={!remindersOn}
        />
        {t('settings.reminderMonthly')}
      </label>
      <p className="fs-12 muted">{t('settings.reminderSchedHint')}</p>
      <div className="bordered r-md p-s12 stack-s8">
        <p className="fs-14 fw-600">{t('settings.reminderSnoozeTitle')}</p>
        <p className={snoozedToday ? 'fs-12 tone-danger' : 'fs-12 muted'}>
          {snoozedToday && snoozeUntil
            ? t('settings.reminderSnoozedUntil', {
                date: formatDate(snoozeUntil, i18n.language === 'en' ? 'en' : 'ar')
              })
            : t('settings.reminderSnoozeActive')}
        </p>
        <p className="fs-12 muted">{t('settings.reminderSnoozeHint')}</p>
        <div className="row row-wrap gap-s8">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!remindersOn}
            onClick={() => void applySnooze(1)}
          >
            {t('settings.reminderSnooze1d')}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!remindersOn}
            onClick={() => void applySnooze(7)}
          >
            {t('settings.reminderSnooze7d')}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!snoozedToday}
            onClick={() => void applySnooze(null)}
          >
            {t('settings.reminderSnoozeResume')}
          </button>
        </div>
      </div>
      <button type="button" className="btn btn-secondary" onClick={() => void testNotify()}>
        {t('settings.testNotify')}
      </button>
    </section>
  )
}

import {
  app,
  BrowserWindow,
  Menu,
  Notification,
  Tray,
  dialog,
  nativeImage,
  type OpenDialogOptions
} from 'electron'
import type Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { runAutoBackupIfDue, runManualAutoBackup } from './autoBackup'
import { isAutoBackupBusy } from './autoBackupStatus'
import { refreshAutoBackupStatusFromDb } from './autoBackup'
import { readUiLocale } from './uiLocale'
import localeAr from '../shared/locales/ar'
import localeEn from '../shared/locales/en'
import { toLocalIsoDate } from '../shared/date'
import { formatDate, formatMoney } from '../shared/format'
import { selectPlural } from '../shared/plural'
import { dbGetSetting, dbSetSetting } from './settings'
import { REMINDER_SNOOZE_UNTIL_KEY } from '../shared/settingsKeys'
import { isReminderSnoozed } from '../shared/reminderSnooze'

let tray: Tray | null = null
let bootstrapTimer: ReturnType<typeof setTimeout> | null = null
let backgroundTimer: ReturnType<typeof setInterval> | null = null
let appQuitting = false

const REMINDER_SENT_PREFIX = 'bg_reminder_'
const DUE_TODAY_SENT_PREFIX = 'bg_due_today_'
export const CLOSE_ACTION_KEY = 'close_action'

export type StoredCloseAction = 'ask' | 'tray' | 'quit'

export function markAppQuitting(): void {
  appQuitting = true
}

export function isAppQuitting(): boolean {
  return appQuitting
}

function trayStrings(database: Database.Database | null) {
  const loc = readUiLocale(database)
  return loc === 'en' ? localeEn.tray : localeAr.tray
}

function notifyStrings(database: Database.Database | null) {
  const loc = readUiLocale(database)
  return loc === 'en' ? localeEn.notify : localeAr.notify
}

function loadTrayIcon(iconPath: string | undefined): Electron.NativeImage {
  if (iconPath && fs.existsSync(iconPath)) {
    const img = nativeImage.createFromPath(iconPath)
    if (!img.isEmpty()) return img.resize({ width: 22, height: 22 })
  }
  return nativeImage.createEmpty()
}

function closeChoiceStrings(database: Database.Database | null) {
  const loc = readUiLocale(database)
  return loc === 'en' ? localeEn.closeChoice : localeAr.closeChoice
}

function readStoredCloseAction(database: Database.Database | null): StoredCloseAction {
  if (!database) return 'ask'
  const raw = dbGetSetting(database, CLOSE_ACTION_KEY)
  if (raw === 'tray' || raw === 'quit') return raw
  return 'ask'
}

async function promptNativeCloseChoice(
  win: BrowserWindow,
  database: Database.Database | null
): Promise<void> {
  const t = closeChoiceStrings(database)
  const { response } = await dialog.showMessageBox(win, {
    type: 'question',
    title: t.title,
    message: t.message,
    buttons: [t.background, t.quit, t.cancel],
    defaultId: 0,
    cancelId: 2,
    noLink: true
  })
  if (response === 0) {
    // Never hide the only window with no tray to bring it back.
    if (tray) win.hide()
    else showMainWindow(win)
  } else if (response === 1) {
    if (isAutoBackupBusy()) return
    markAppQuitting()
    app.quit()
  }
}

export function installWindowCloseHandler(
  win: BrowserWindow,
  getDb: () => Database.Database | null
): void {
  win.on('close', (e) => {
    if (appQuitting) return
    e.preventDefault()

    const database = getDb()
    const stored = readStoredCloseAction(database)
    if (stored === 'tray') {
      // Fall back to the ask/quit flow when there is no tray to restore from.
      if (tray) {
        win.hide()
        return
      }
    }
    if (stored === 'quit') {
      if (isAutoBackupBusy()) {
        win.webContents.send('app:closeRequested')
        return
      }
      markAppQuitting()
      app.quit()
      return
    }

    if (win.webContents.isDestroyed() || win.webContents.isLoading()) {
      void promptNativeCloseChoice(win, database)
      return
    }

    win.webContents.send('app:closeRequested')
  })
}

export function installTray(opts: {
  win: BrowserWindow
  iconPath: string | undefined
  getDb: () => Database.Database | null
}): void {
  const { win, iconPath, getDb } = opts
  const icon = loadTrayIcon(iconPath)
  if (icon.isEmpty()) {
    console.warn('[subtally] tray icon unavailable — the tray action is disabled')
    return
  }

  destroyTray()
  tray = new Tray(icon)
  tray.setToolTip('Subtally')

  const rebuildMenu = () => {
    const database = getDb()
    const t = trayStrings(database)
    const dueCount = countDueToday(database)
    const label = dueCount > 0 ? `${t.show} (${dueCount})` : t.show
    const menu = Menu.buildFromTemplate([
      { label, click: () => showMainWindow(win) },
      { type: 'separator' },
      {
        label: t.quit,
        click: () => {
          if (isAutoBackupBusy()) {
            showMainWindow(win)
            win.webContents.send('app:closeRequested')
            return
          }
          markAppQuitting()
          app.quit()
        }
      }
    ])
    tray?.setContextMenu(menu)
    if (dueCount > 0) {
      tray?.setToolTip(`${t.tooltipDue} (${dueCount})`)
    } else {
      tray?.setToolTip(t.tooltip)
    }
  }

  rebuildMenu()
  tray.on('click', () => showMainWindow(win))
  tray.on('right-click', () => rebuildMenu())

  setInterval(rebuildMenu, 5 * 60 * 1000)
}

export function showMainWindow(win: BrowserWindow | null): void {
  if (!win || win.isDestroyed()) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}

function countDueToday(database: Database.Database | null): number {
  if (!database) return 0
  const today = toLocalIsoDate()
  const row = database
    .prepare(
      `SELECT COUNT(*) AS n FROM subscriptions
       WHERE cancelled_at IS NULL
         AND paused_at IS NULL
         AND billing_model != 'free_account'
         AND next_due_date IS NOT NULL
         AND next_due_date <= ?`
    )
    .get(today) as { n: number }
  return Number(row?.n ?? 0)
}

function sentFlagPath(key: string): string {
  return path.join(app.getPath('userData'), `${key}.flag`)
}

/** Reminder flags are written once per day and were never cleaned up. */
function pruneSentFlags(maxAgeDays = 14): void {
  try {
    const dir = app.getPath('userData')
    const cutoff = Date.now() - maxAgeDays * 86400000
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.flag')) continue
      const full = path.join(dir, name)
      try {
        if (fs.statSync(full).mtimeMs < cutoff) fs.unlinkSync(full)
      } catch {
        /* skip unreadable entries */
      }
    }
  } catch {
    /* best effort */
  }
}

function wasSentToday(flagKey: string): boolean {
  const today = toLocalIsoDate()
  const fp = sentFlagPath(`${flagKey}_${today}`)
  return fs.existsSync(fp)
}

function markSentToday(flagKey: string): void {
  const today = toLocalIsoDate()
  const fp = sentFlagPath(`${flagKey}_${today}`)
  try {
    fs.writeFileSync(fp, '1', 'utf8')
  } catch {
    /* ignore */
  }
}

/**
 * Where a reminder click should land. Linux notifications have no action
 * buttons in Electron, so clicking one focuses the window on the screen where
 * the due accounts — and their "mark paid" button — are.
 */
export const DUE_ROUTE = '/accounts?status=dueSoon'

let notificationNavigator: ((route: string) => void) | null = null

export function setNotificationNavigator(fn: ((route: string) => void) | null): void {
  notificationNavigator = fn
}

function showReminder(title: string, body: string, route: string = DUE_ROUTE): void {
  const notification = new Notification({ title, body })
  notification.on('click', () => notificationNavigator?.(route))
  notification.show()
}

function runBackgroundReminders(database: Database.Database): void {
  if (dbGetSetting(database, 'reminders_enabled') !== '1') return
  if (!Notification.isSupported()) return
  // Snoozed until a later day: stay quiet, but keep running so it resumes by itself.
  if (isReminderSnoozed(dbGetSetting(database, REMINDER_SNOOZE_UNTIL_KEY), toLocalIsoDate())) return

  const n = notifyStrings(database)
  const uiLocale = readUiLocale(database)
  const today = toLocalIsoDate()

  const dueToday = database
    .prepare(
      `SELECT title, amount_original, currency_code, account_label
       FROM subscriptions
       WHERE cancelled_at IS NULL
         AND paused_at IS NULL
         AND billing_model != 'free_account'
         AND next_due_date IS NOT NULL
         AND next_due_date <= ?
       ORDER BY next_due_date ASC, title ASC
       LIMIT 8`
    )
    .all(today) as Array<{
    title: string
    amount_original: number
    currency_code: string
    account_label: string | null
  }>

  if (dueToday.length > 0 && !wasSentToday(DUE_TODAY_SENT_PREFIX)) {
    const lines = dueToday.map((s) => {
      const acc = s.account_label?.trim() ? ` (${s.account_label.trim()})` : ''
      return `• ${s.title}${acc}: ${formatMoney(s.amount_original, s.currency_code, uiLocale)}`
    })
    showReminder(
      n.dueTodayTitle,
      `${selectPlural(n, 'dueTodayIntro', dueToday.length, uiLocale).replace('{{count}}', String(dueToday.length))}\n${lines.join('\n')}`
    )
    markSentToday(DUE_TODAY_SENT_PREFIX)
  }

  const daysStr = dbGetSetting(database, 'reminder_due_days')
  const days = Math.max(1, Math.min(90, parseInt(daysStr ?? '7', 10) || 7))
  const horizon = new Date()
  horizon.setDate(horizon.getDate() + days)
  const horizonStr = toLocalIsoDate(horizon)

  const upcoming = database
    .prepare(
      `SELECT title, next_due_date, amount_original, currency_code
       FROM subscriptions
       WHERE cancelled_at IS NULL
         AND paused_at IS NULL
         AND billing_model != 'free_account'
         AND next_due_date IS NOT NULL
         AND next_due_date > ?
         AND next_due_date <= ?
       ORDER BY next_due_date ASC
       LIMIT 10`
    )
    .all(today, horizonStr) as Array<{
    title: string
    next_due_date: string
    amount_original: number
    currency_code: string
  }>

  if (upcoming.length > 0 && !wasSentToday(REMINDER_SENT_PREFIX)) {
    const lines = upcoming.map(
      (s) =>
        `• ${s.title}: ${formatDate(s.next_due_date, uiLocale)} — ${formatMoney(s.amount_original, s.currency_code, uiLocale)}`
    )
    showReminder(
      n.digestTitle,
      `${selectPlural(n, 'digestIntro', upcoming.length, uiLocale).replace('{{count}}', String(upcoming.length)).replace('{{days}}', String(days))}\n${lines.join('\n')}`
    )
    markSentToday(REMINDER_SENT_PREFIX)
  }
}

export function tickBackgroundServices(getDb: () => Database.Database | null): void {
  const database = getDb()
  if (!database) return
  pruneSentFlags()
  runBackgroundReminders(database)
  runAutoBackupIfDue(database)
}

export function startBackgroundServices(getDb: () => Database.Database | null): void {
  if (backgroundTimer) clearInterval(backgroundTimer)
  if (bootstrapTimer) clearTimeout(bootstrapTimer)
  bootstrapTimer = setTimeout(() => {
    bootstrapTimer = null
    tickBackgroundServices(getDb)
  }, 45_000)
  backgroundTimer = setInterval(() => tickBackgroundServices(getDb), 30 * 60 * 1000)
}

export async function runAutoBackupNow(
  getDb: () => Database.Database | null
): Promise<{ ok: true; path: string } | { ok: false; error?: string; skipped?: boolean }> {
  const database = getDb()
  if (!database) return { ok: false, error: 'no-database' }
  return runManualAutoBackup(database)
}

export async function chooseAutoBackupDir(
  win: BrowserWindow | null,
  getDb: () => Database.Database | null
): Promise<{ ok: true; path: string } | { ok: false; canceled?: boolean }> {
  const database = getDb()
  const loc = readUiLocale(database)
  const title =
    loc === 'en' ? localeEn.settings.autoBackupChooseDir : localeAr.settings.autoBackupChooseDir
  const dlgOpts: OpenDialogOptions = {
    title,
    properties: ['openDirectory', 'createDirectory']
  }
  const { canceled, filePaths } =
    win && !win.isDestroyed()
      ? await dialog.showOpenDialog(win, dlgOpts)
      : await dialog.showOpenDialog(dlgOpts)
  if (canceled || !filePaths?.[0]) return { ok: false, canceled: true }
  if (database) {
    dbSetSetting(database, 'auto_backup_dir', filePaths[0])
    // Without this the footer stayed on "hidden" until the next data change.
    refreshAutoBackupStatusFromDb(database)
  }
  return { ok: true, path: filePaths[0] }
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
}

/** Stop background timers (called on quit). */
export function stopBackgroundServices(): void {
  if (backgroundTimer) {
    clearInterval(backgroundTimer)
    backgroundTimer = null
  }
  if (bootstrapTimer) {
    clearTimeout(bootstrapTimer)
    bootstrapTimer = null
  }
}

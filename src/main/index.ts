import { app, BrowserWindow, dialog, ipcMain, Menu, Notification, shell } from 'electron'
import { dbDelSetting, dbGetSetting, dbSetSetting } from './settings'
import {
  AUTO_BACKUP_DAYS_KEY,
  AUTO_BACKUP_DIR_KEY,
  AUTO_BACKUP_ENABLED_KEY,
  LAST_AUTO_BACKUP_AT_KEY,
  PIN_ENABLED_KEY,
  PIN_HASH_KEY,
  PIN_SALT_KEY
} from '../shared/settingsKeys'
import { buildDiagnosticsReport, formatDiagnosticsReport } from './diagnostics'
import {
  PinAttemptLimiter,
  hashPin,
  isPinLongEnough,
  pinIsChangeAuthorised,
  verifyPinScrypt
} from './pin'
import path from 'node:path'
import fs from 'node:fs'
import Database from 'better-sqlite3'
import { CURRENT_SCHEMA_VERSION, runMigrations } from './migrations'
import { registerCoreIpc } from './ipc'
import { registerBackupIpc } from './backupIpc'
import { registerReportIpc } from './reportIpc'
import { registerAttachmentIpc } from './attachmentIpc'
import { isManagedSnapshotPath, listSnapshots, restoreSnapshotFile } from './snapshots'
import { electronUiStrings, electronFatalStartupDialog } from './uiLocale'
import { migrateLegacyProfile } from './profileMigration'
import {
  chooseAutoBackupDir,
  installTray,
  installWindowCloseHandler,
  isAppQuitting,
  markAppQuitting,
  runAutoBackupNow,
  showMainWindow,
  startBackgroundServices,
  setNotificationNavigator,
  stopBackgroundServices,
  destroyTray
} from './backgroundServices'
import {
  resetAutoBackupScheduler,
  setAutoBackupPassphrase,
  refreshAutoBackupStatusFromDb,
  scheduleBackupAfterDataChange,
  sqlBatchIsMutating
} from './autoBackup'
import {
  getAutoBackupStatus,
  isAutoBackupBusy,
  setAutoBackupStatusNotifier
} from './autoBackupStatus'

// electron-vite layout: out/main/index.js, out/preload/index.js, out/renderer/index.html.
// `__dirname` resolves to out/main in production and is provided by the CJS build.
// Fix the runtime identity before Electron derives any app-data paths.
app.setName('Subtally')

const rendererIndexHtml = path.join(__dirname, '../renderer/index.html')

let win: BrowserWindow | null = null
let db: Database.Database | null = null

const APP_LANGUAGE_KEY = 'app_language'

/** Window icon: packaged copy first, then the repo's generated icon, then the app mark. */
function resolveWindowIconPath(): string | undefined {
  const candidates = app.isPackaged
    ? [path.join(process.resourcesPath, 'icon.png')]
    : [
        path.join(__dirname, '../../build/icon.png'),
        path.join(__dirname, '../../src/renderer/public/app-icon.png')
      ]
  return candidates.find((candidate) => fs.existsSync(candidate))
}

/** Reload the renderer at the hash-router root (used after a database reset). */
async function loadRendererHashHome(targetWin?: BrowserWindow | null): Promise<void> {
  const w = targetWin ?? BrowserWindow.getFocusedWindow() ?? win
  if (!w || w.isDestroyed()) return
  try {
    const devServerUrl = process.env['ELECTRON_RENDERER_URL']
    if (devServerUrl) {
      await w.loadURL(`${String(devServerUrl).replace(/\/$/, '')}/#/`)
      return
    }
    await w.loadFile(rendererIndexHtml, { hash: '/' })
  } catch (e) {
    console.error('[subtally] loadRendererHashHome', e)
  }
}

/**
 * Focus the window and ask the renderer to open a route. Used when a desktop
 * notification is clicked: Linux notifications carry no action buttons, so
 * opening the relevant screen is the closest working equivalent.
 */
function navigateRenderer(route: string): void {
  if (!win || win.isDestroyed()) return
  showMainWindow(win)
  const send = (): void => {
    if (win && !win.isDestroyed()) win.webContents.send('app:navigate', route)
  }
  // A click that lands while the window is still loading would be dropped.
  if (win.webContents.isLoading()) win.webContents.once('did-finish-load', send)
  else send()
}

/** Map Tauri-style $1 placeholders to better-sqlite3 `?` (same arg order). */
function normalizeSql(sql: string): string {
  return sql.replace(/\$(\d+)/g, '?')
}

const pinLimiter = new PinAttemptLimiter()

function closeDatabase(): void {
  resetAutoBackupScheduler()
  if (!db) return
  try {
    db.close()
  } catch {
    /* ignore */
  }
  db = null
}

/** Current schema version of an open database (0 for a fresh file). */
function readSchemaVersion(database: Database.Database): number {
  try {
    database.exec('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)')
    const row = database.prepare('SELECT version FROM schema_version LIMIT 1').get() as
      { version: number } | undefined
    return row?.version ?? 0
  } catch {
    return 0
  }
}

/**
 * Copy the database before a migration rewrites it, so a failed upgrade can
 * always be recovered by hand. Uses `VACUUM INTO` for a consistent snapshot of
 * a WAL database, falling back to a plain file copy.
 */
function snapshotBeforeMigration(database: Database.Database, userDataDir: string): void {
  try {
    const dir = path.join(userDataDir, 'pre-migration-backups')
    fs.mkdirSync(dir, { recursive: true })
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const target = path.join(dir, `subtally-v${readSchemaVersion(database)}-${stamp}.db`)
    try {
      database.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`)
    } catch {
      database.pragma('wal_checkpoint(TRUNCATE)')
      fs.copyFileSync(path.join(userDataDir, 'subtally.db'), target)
    }
    console.log(`[subtally] pre-migration snapshot written to ${target}`)
  } catch (e) {
    console.error('[subtally] pre-migration snapshot failed', e)
  }
}

function openDatabase(): void {
  const dir = app.getPath('userData')
  const fp = path.join(dir, 'subtally.db')
  try {
    db = new Database(fp)
    db.pragma('journal_mode = WAL')
    db.pragma('busy_timeout = 5000')
    db.pragma('foreign_keys = ON')

    const version = readSchemaVersion(db)
    if (version > CURRENT_SCHEMA_VERSION) {
      throw new Error(
        `database schema v${version} is newer than this build supports (v${CURRENT_SCHEMA_VERSION}); ` +
          'install the newer version of the app or restore an older backup'
      )
    }
    if (version > 0 && version < CURRENT_SCHEMA_VERSION) {
      snapshotBeforeMigration(db, dir)
    }

    runMigrations(db)
    refreshAutoBackupStatusFromDb(db)
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e)
    console.error(`[subtally] failed to open database (${fp}): ${detail}`)
    throw e
  }
}

/** Only ever hand http(s)/mailto links to the OS: `shell.openExternal` would
 * otherwise happily launch `file:`, `smb:` or any registered custom scheme. */
function openExternalSafely(url: unknown): Promise<void> {
  if (typeof url !== 'string') return Promise.resolve()
  try {
    const parsed = new URL(url)
    if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
      console.warn(`[subtally] refused to open ${parsed.protocol} URL`)
      return Promise.resolve()
    }
    return shell.openExternal(parsed.toString())
  } catch {
    return Promise.resolve()
  }
}

function reportFatalStartup(title: string, detail: string): void {
  console.error(`[subtally] ${title}: ${detail}`)
  try {
    dialog.showErrorBox(title, detail)
  } catch {
    /* headless */
  }
}

/** First run: seed English so every new install opens in English by default. */
function seedDefaultLanguage(): void {
  if (db && !dbGetSetting(db, APP_LANGUAGE_KEY)) {
    dbSetSetting(db, APP_LANGUAGE_KEY, 'en')
  }
}

function registerIpc(): void {
  registerCoreIpc({
    getLanguage: () => {
      const stored = db ? dbGetSetting(db, APP_LANGUAGE_KEY) : null
      return stored === 'ar' ? 'ar' : 'en'
    },
    setLanguage: (language) => {
      if (db) dbSetSetting(db, APP_LANGUAGE_KEY, language)
    }
  })

  setAutoBackupStatusNotifier((status) => {
    if (win && !win.isDestroyed()) {
      win.webContents.send('backup:autoStatusChanged', status)
    }
  })

  // Reminder notifications open the accounts list filtered to what is due.
  setNotificationNavigator((route) => navigateRenderer(route))

  ipcMain.handle('backup:getAutoStatus', () => getAutoBackupStatus())
  ipcMain.handle('backup:refreshAutoStatus', () => {
    if (db) refreshAutoBackupStatusFromDb(db)
    return getAutoBackupStatus()
  })

  ipcMain.handle('db:select', (_evt, sql: string, params: unknown[]) => {
    if (!db) throw new Error('Database not ready')
    const stmt = db.prepare(normalizeSql(sql))
    return stmt.all(...params)
  })
  ipcMain.handle('db:execute', (_evt, sql: string, params: unknown[]) => {
    if (!db) throw new Error('Database not ready')
    const stmt = db.prepare(normalizeSql(sql))
    const info = stmt.run(...params)
    // `reader` is SQLite's own answer: false means the statement returns no rows,
    // i.e. it mutated data (the regex missed CTE-wrapped DML).
    if (info.changes > 0 && !stmt.reader) {
      scheduleBackupAfterDataChange(db)
    }
    return {
      changes: info.changes,
      lastInsertRowid: Number(info.lastInsertRowid)
    }
  })
  ipcMain.handle('db:transaction', (_evt, raw: unknown) => {
    if (!db) throw new Error('Database not ready')
    if (!Array.isArray(raw) || raw.length === 0) {
      throw new Error('db_transaction_invalid')
    }
    const sqls: string[] = []
    const txn = db.transaction(() => {
      for (const item of raw) {
        const rec =
          item && typeof item === 'object' && 'sql' in item
            ? (item as { sql: unknown; params?: unknown })
            : null
        if (
          rec == null ||
          typeof rec.sql !== 'string' ||
          !(rec.params === undefined || Array.isArray(rec.params))
        ) {
          throw new Error('db_transaction_op_invalid')
        }
        sqls.push(rec.sql)
        const params = rec.params ?? []
        const stmt = db!.prepare(normalizeSql(rec.sql))
        stmt.run(...params)
      }
    })
    txn()
    if (sqlBatchIsMutating(sqls)) {
      scheduleBackupAfterDataChange(db)
    }
  })
  ipcMain.handle('shell:openExternal', (_evt, url: string) => openExternalSafely(url))

  ipcMain.handle('app:resetLocalDatabase', async () => {
    try {
      const dir = app.getPath('userData')
      const fp = path.join(dir, 'subtally.db')
      closeDatabase()
      const failedParts: string[] = []
      for (const p of [fp, `${fp}-wal`, `${fp}-shm`]) {
        try {
          if (fs.existsSync(p)) fs.unlinkSync(p)
        } catch {
          failedParts.push(path.basename(p))
        }
      }
      const removed = !fs.existsSync(fp)
      openDatabase()
      await loadRendererHashHome()
      if (!removed) {
        return {
          ok: false as const,
          error: `could not delete the local database (${failedParts.join(', ') || 'unknown'})`
        }
      }
      return { ok: true as const }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  })

  ipcMain.handle('notification:show', (_evt, opts: unknown) => {
    if (!Notification.isSupported()) return false
    if (typeof opts !== 'object' || opts === null) return false
    const { title, body, route } = opts as { title?: unknown; body?: unknown; route?: unknown }
    if (typeof title !== 'string' || typeof body !== 'string') return false
    const notification = new Notification({ title, body })
    if (typeof route === 'string' && route.startsWith('/')) {
      notification.on('click', () => navigateRenderer(route))
    }
    notification.show()
    return true
  })

  ipcMain.handle('backup:listSnapshots', () => listSnapshots(app.getPath('userData')))
  /**
   * Writes a support file describing the environment and the database's health.
   * Row counts only — never account titles, amounts or logins.
   */
  ipcMain.handle('app:exportDiagnostics', async () => {
    const database = db
    const w = win
    if (!database) return { ok: false as const, error: 'no-database' }
    if (!w) return { ok: false as const, error: 'no-window' }

    const userDataDir = app.getPath('userData')
    const dbPath = path.join(userDataDir, 'subtally.db')
    let dbSizeBytes: number | null = null
    try {
      dbSizeBytes = fs.statSync(dbPath).size
    } catch {
      /* the file is missing; the report says so through `sizeBytes: null` */
    }

    const report = buildDiagnosticsReport({
      db: database,
      dbPath,
      dbSizeBytes,
      schemaVersion: readSchemaVersion(database),
      appVersion: app.getVersion(),
      versions: {
        electron: process.versions.electron ?? '',
        chrome: process.versions.chrome ?? '',
        node: process.versions.node ?? '',
        v8: process.versions.v8 ?? ''
      },
      platform: process.platform,
      arch: process.arch,
      locale: dbGetSetting(database, APP_LANGUAGE_KEY) ?? 'en',
      searchIndexed: Boolean(
        database
          .prepare(
            "SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'subscriptions_fts' LIMIT 1"
          )
          .get()
      ),
      snapshots: listSnapshots(userDataDir),
      autoBackup: {
        enabled: dbGetSetting(database, AUTO_BACKUP_ENABLED_KEY) === '1',
        days: Number(dbGetSetting(database, AUTO_BACKUP_DAYS_KEY) ?? 30) || 30,
        dirConfigured: Boolean(dbGetSetting(database, AUTO_BACKUP_DIR_KEY)),
        lastRunAt: dbGetSetting(database, LAST_AUTO_BACKUP_AT_KEY)
      }
    })

    const locale = electronUiStrings(database)
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const { filePath, canceled } = await dialog.showSaveDialog(w, {
      title: locale.diagnosticsSaveTitle,
      defaultPath: `subtally-diagnostics-${stamp}.txt`,
      filters: [{ name: 'Text', extensions: ['txt'] }]
    })
    if (canceled || !filePath) return { ok: false as const, canceled: true }

    try {
      fs.writeFileSync(
        filePath,
        `${formatDiagnosticsReport(report)}\n\n${JSON.stringify(report, null, 2)}\n`,
        'utf8'
      )
      return { ok: true as const, path: filePath }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  })

  /**
   * Puts one of the app's own recovery copies back. Unlike an import this swaps
   * the database file itself, so the connection is closed, the copy is made
   * (itself reversible), and the database is reopened and migrated.
   */
  ipcMain.handle('backup:restoreSnapshot', async (_evt, raw: unknown) => {
    const snapshotPath =
      raw && typeof raw === 'object' ? (raw as { snapshotPath?: unknown }).snapshotPath : undefined
    const userDataDir = app.getPath('userData')
    if (!isManagedSnapshotPath(userDataDir, snapshotPath)) {
      return { ok: false as const, error: 'snapshot-invalid' }
    }
    const dbPath = path.join(userDataDir, 'subtally.db')
    closeDatabase()
    try {
      const { safetyPath } = restoreSnapshotFile({
        userDataDir,
        dbPath,
        snapshotPath: snapshotPath as string
      })
      openDatabase()
      await loadRendererHashHome()
      return { ok: true as const, safetyPath }
    } catch (e) {
      // Never leave the app without a database: reopen whatever is on disk now.
      try {
        openDatabase()
      } catch {
        /* reported below */
      }
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  })

  ipcMain.handle('security:pinStatus', () => {
    if (!db) return { enabled: false, hasPin: false }
    const enabled = dbGetSetting(db, PIN_ENABLED_KEY) === '1'
    const hasPin = Boolean(dbGetSetting(db, PIN_HASH_KEY))
    return { enabled, hasPin }
  })

  ipcMain.handle('security:setPin', (_evt, pin: string, currentPin?: string) => {
    if (!db || !isPinLongEnough(pin)) {
      return { ok: false as const, error: 'bad_pin' }
    }
    if (!pinIsChangeAuthorised(db, currentPin)) {
      return { ok: false as const, error: 'wrong_pin' }
    }
    const { salt, hash } = hashPin(pin)
    dbSetSetting(db, PIN_SALT_KEY, salt)
    dbSetSetting(db, PIN_HASH_KEY, hash)
    dbSetSetting(db, PIN_ENABLED_KEY, '1')
    return { ok: true as const }
  })

  ipcMain.handle('security:clearPin', (_evt, currentPin?: string) => {
    if (!db) return { ok: false as const }
    if (!pinIsChangeAuthorised(db, currentPin)) {
      return { ok: false as const, error: 'wrong_pin' }
    }
    dbDelSetting(db, PIN_SALT_KEY)
    dbDelSetting(db, PIN_HASH_KEY)
    dbSetSetting(db, PIN_ENABLED_KEY, '0')
    return { ok: true as const }
  })

  ipcMain.handle('security:verifyPin', (_evt, pin: string) => {
    if (!db || typeof pin !== 'string') return false
    if (pinLimiter.isLocked()) return false
    const salt = dbGetSetting(db, PIN_SALT_KEY)
    const hash = dbGetSetting(db, PIN_HASH_KEY)
    if (!salt || !hash) return false
    // The limiter also decides whether this attempt counts at all.
    const ok = pinLimiter.record(verifyPinScrypt(pin, salt, hash))
    // Holding the PIN for the session is what lets automatic backups be
    // encrypted while the app is unlocked; it is never written to disk.
    if (ok) setAutoBackupPassphrase(pin)
    return ok
  })

  registerBackupIpc(
    () => db,
    () => win,
    () => {
      if (db) scheduleBackupAfterDataChange(db)
    }
  )
  registerReportIpc()
  registerAttachmentIpc()

  ipcMain.handle('app:showWindow', () => {
    showMainWindow(win)
    return { ok: true as const }
  })

  ipcMain.handle('backup:autoRun', async () => runAutoBackupNow(() => db))

  ipcMain.handle('backup:chooseAutoDir', async () => chooseAutoBackupDir(win, () => db))

  ipcMain.handle('app:resolveClose', (_evt, payload: { action?: string; remember?: boolean }) => {
    if (!win || win.isDestroyed()) return { ok: false as const }
    const action = payload?.action
    if (action !== 'tray' && action !== 'quit') return { ok: true as const }
    if (action === 'quit' && isAutoBackupBusy()) {
      return { ok: false as const, error: 'backup-in-progress' }
    }
    if (payload?.remember && db) {
      dbSetSetting(db, 'close_action', action)
    }
    if (action === 'tray') {
      win.hide()
      return { ok: true as const }
    }
    markAppQuitting()
    app.quit()
    return { ok: true as const }
  })
}

function createWindow(): void {
  const iconPath = resolveWindowIconPath()
  win = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    title: 'Subtally',
    backgroundColor: '#f2f5fb',
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  win.once('ready-to-show', () => {
    win?.show()
  })

  installWindowCloseHandler(win, () => db)
  installTray({ win, iconPath, getDb: () => db })
  startBackgroundServices(() => db)

  win.webContents.setWindowOpenHandler(({ url }) => {
    void openExternalSafely(url)
    return { action: 'deny' }
  })

  // The preload exposes raw SQL and destructive IPC, so never let the window
  // navigate away from the app itself.
  win.webContents.on('will-navigate', (event, url) => {
    const devServerUrl = process.env['ELECTRON_RENDERER_URL']
    if (devServerUrl && url.startsWith(devServerUrl)) return
    event.preventDefault()
    console.warn(`[subtally] blocked navigation to ${url}`)
  })

  win.webContents.on('context-menu', (_event, params) => {
    const locale = electronUiStrings(db)
    const template: Electron.MenuItemConstructorOptions[] = []
    if (params.isEditable) {
      template.push(
        { role: 'cut', label: locale.menuCut },
        { role: 'copy', label: locale.menuCopy },
        { role: 'paste', label: locale.menuPaste },
        { type: 'separator' },
        { role: 'selectAll', label: locale.menuSelectAll }
      )
    } else if (params.selectionText?.trim()) {
      template.push({ role: 'copy', label: locale.menuCopy })
    }
    if (template.length === 0) return
    const menu = Menu.buildFromTemplate(template)
    menu.popup({ window: win! })
  })

  void loadRendererHashHome(win)
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  console.error(
    '[subtally] another instance is running, or a stale lock remains. Close the app or remove Singleton* under:'
  )
  console.error(`  ${app.getPath('userData')}`)
  app.quit()
} else {
  app.on('second-instance', () => {
    // `focus()` alone does nothing when the window was hidden to the tray, so a
    // second launch looked like a no-op.
    showMainWindow(win)
  })

  app.on('before-quit', () => {
    markAppQuitting()
    stopBackgroundServices()
    destroyTray()
    closeDatabase()
  })

  app.on('window-all-closed', () => {
    if (isAppQuitting()) {
      win = null
      app.quit()
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })

  app.whenReady().then(() => {
    try {
      Menu.setApplicationMenu(null)
      const migrated = migrateLegacyProfile(app.getPath('appData'), app.getPath('userData'))
      if (migrated.migratedFrom) {
        console.log(`[subtally] imported the profile from ${migrated.migratedFrom}`)
      }
      openDatabase()
      seedDefaultLanguage()
      registerIpc()
      createWindow()
    } catch (e) {
      const detail = e instanceof Error ? e.message : String(e)
      const userData = app.getPath('userData')
      const fatal = electronFatalStartupDialog(db, detail, path.join(userData, 'subtally.db'))
      reportFatalStartup(fatal.title, fatal.body)
      app.exit(1)
    }
  })
}

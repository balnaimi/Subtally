/**
 * One-time profile hand-off from the pre-5.0 local data directory.
 *
 * Electron keeps app data under `appData/<app name>`. Subtally now sets its own
 * name; the previous build used the old product name. When the new database is
 * missing but an old one exists, copy it once so existing subscriptions, PIN and
 * settings survive the rename. Nothing is deleted from the old directory.
 */
import fs from 'node:fs'
import path from 'node:path'

const CURRENT_DB = 'subtally.db'
const LEGACY_DB = 'ishtarkati.db'
const LEGACY_PROFILE_NAMES = ['Ishtarkati', 'ishtarkati']
const SQLITE_SIDECARS = ['', '-wal', '-shm']

export interface ProfileMigrationResult {
  /** Directory the database was copied from, or null when nothing was copied. */
  migratedFrom: string | null
}

/** Copy legacy SQLite sidecars into the new profile. Returns the source dir on success. */
export function migrateLegacyProfile(
  appDataDir: string,
  userDataDir: string
): ProfileMigrationResult {
  if (fs.existsSync(path.join(userDataDir, CURRENT_DB))) return { migratedFrom: null }

  for (const name of LEGACY_PROFILE_NAMES) {
    const legacyDir = path.join(appDataDir, name)
    const legacyDb = path.join(legacyDir, LEGACY_DB)
    if (!fs.existsSync(legacyDb)) continue

    try {
      fs.mkdirSync(userDataDir, { recursive: true })
      for (const suffix of SQLITE_SIDECARS) {
        const source = legacyDb + suffix
        if (fs.existsSync(source)) {
          fs.copyFileSync(source, path.join(userDataDir, CURRENT_DB + suffix))
        }
      }
      return { migratedFrom: legacyDir }
    } catch (error) {
      // A partial copy would look like an existing database on the next launch.
      for (const suffix of SQLITE_SIDECARS) {
        try {
          fs.rmSync(path.join(userDataDir, CURRENT_DB + suffix), { force: true })
        } catch {
          /* best effort */
        }
      }
      console.warn(
        `[subtally] could not copy the legacy profile from ${legacyDir}:`,
        error instanceof Error ? error.message : error
      )
    }
  }

  return { migratedFrom: null }
}

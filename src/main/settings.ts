/**
 * Minimal `settings` table access shared by the main-process modules.
 *
 * This used to be copy-pasted into `index.ts`, `autoBackup.ts` and
 * `backgroundServices.ts`; one implementation keeps them from drifting.
 */

import type Database from 'better-sqlite3'

export function dbGetSetting(database: Database.Database, key: string): string | null {
  const row = database.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    { value: string } | undefined
  return row?.value ?? null
}

export function dbSetSetting(database: Database.Database, key: string, value: string): void {
  database
    .prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    )
    .run(key, value)
}

export function dbDelSetting(database: Database.Database, key: string): void {
  database.prepare('DELETE FROM settings WHERE key = ?').run(key)
}

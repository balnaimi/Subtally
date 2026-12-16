/**
 * A real SQLite database with the app's real schema, for tests.
 *
 * `runMigrations` lives in `src/main/migrations.ts` (free of Electron) so tests
 * exercise the same schema the packaged app creates.
 */
import Database from 'better-sqlite3'
import { runMigrations } from '../../src/main/migrations'

export type TestDb = Database.Database

/** Fresh in-memory database migrated to the current schema version. */
export function createTestDb(): TestDb {
  const db = new Database(':memory:')
  db.pragma('journal_mode = MEMORY')
  db.pragma('foreign_keys = ON')
  runMigrations(db)
  return db
}

/** SQLite settings keys — code identifiers in English. */

export const THEME_MODE_KEY = 'theme_mode'
export const MONTHLY_BUDGET_LIMIT_KEY = 'monthly_budget_limit'
export const AUTO_BACKUP_ENABLED_KEY = 'auto_backup_enabled'
export const AUTO_BACKUP_DAYS_KEY = 'auto_backup_days'
export const AUTO_BACKUP_DIR_KEY = 'auto_backup_dir'
export const DEVICE_NAME_KEY = 'device_name'
export const LAST_AUTO_BACKUP_AT_KEY = 'last_auto_backup_at'
export const LAST_MANUAL_BACKUP_AT_KEY = 'last_manual_backup_at'

/** PIN lock — never exported in a backup and never applied on import. */
export const PIN_ENABLED_KEY = 'pin_enabled'
export const PIN_SALT_KEY = 'app_pin_salt'
export const PIN_HASH_KEY = 'app_pin_hash'
export const PIN_AUTO_LOCK_MINUTES_KEY = 'pin_auto_lock_minutes'

/** When '1', automatic backups are encrypted with the app-lock PIN. */
export const AUTO_BACKUP_ENCRYPT_KEY = 'auto_backup_encrypt'

/** Last local day to keep desktop reminders quiet (inclusive), `YYYY-MM-DD`. */
export const REMINDER_SNOOZE_UNTIL_KEY = 'reminder_snooze_until'

/** Whether this SQLite build could build the full-text search index. */
export const SEARCH_FTS_ENABLED_KEY = 'search_fts_enabled'

/** Settings tied to this machine — never overwritten when restoring a backup from another device. */
export const DEVICE_LOCAL_SETTINGS_KEYS = [
  DEVICE_NAME_KEY,
  AUTO_BACKUP_DIR_KEY,
  LAST_AUTO_BACKUP_AT_KEY,
  LAST_MANUAL_BACKUP_AT_KEY,
  // A snooze is about this machine's notifications, so it is never overwritten
  // by a restore from another device.
  REMINDER_SNOOZE_UNTIL_KEY,
  // The PIN belongs to this installation: a restore must not replace or clear it.
  PIN_ENABLED_KEY,
  PIN_SALT_KEY,
  PIN_HASH_KEY,
  PIN_AUTO_LOCK_MINUTES_KEY
] as const

/** Settings that are never written to a backup file. */
export const NON_EXPORTABLE_SETTINGS_KEYS = [
  PIN_ENABLED_KEY,
  PIN_SALT_KEY,
  PIN_HASH_KEY,
  PIN_AUTO_LOCK_MINUTES_KEY,
  // Records whether this installation could build the search index; that is a
  // property of the SQLite build here, not of the user's data.
  SEARCH_FTS_ENABLED_KEY
] as const
/** ask | tray | quit — when closing the main window */
export const CLOSE_ACTION_KEY = 'close_action'

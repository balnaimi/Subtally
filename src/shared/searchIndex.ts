/**
 * Full-text search index for the accounts list.
 *
 * The index is an FTS5 external-content table over `subscriptions` that uses the
 * `trigram` tokenizer. Trigram means `MATCH` keeps the *substring* semantics the
 * list always had (`LIKE '%term%'`), so searching a fragment in the middle of an
 * Arabic or Latin word keeps working — it is only much faster, because SQLite
 * reads the index instead of scanning every row.
 *
 * Shared by the migration that builds it (main process) and the query builder
 * that reads it (renderer), so both agree on the name.
 */

/** FTS5 table mirroring the searchable `subscriptions` columns. */
export const SUBSCRIPTIONS_FTS_TABLE = 'subscriptions_fts'

/**
 * The trigram tokenizer can only match three characters or more, so shorter
 * searches fall back to the original `LIKE` scan.
 */
export const FTS_MIN_QUERY_LENGTH = 3

/**
 * Turns free text into an FTS5 phrase query. Wrapping the term in double quotes
 * makes every other character literal — no user input can be read as an FTS5
 * operator — and a doubled `"` escapes a quote inside the term itself.
 */
export function toFtsPhrase(raw: string): string {
  return `"${raw.replace(/"/g, '""')}"`
}

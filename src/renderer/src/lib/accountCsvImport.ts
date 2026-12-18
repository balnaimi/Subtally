import { hostnameNorm, normalizeTitle } from './subscriptionSimilarity'
import { normalizeWebsiteUrlForStorage } from './siteFavicon'

export type AccountCsvImportErrorCode = 'empty' | 'invalid' | 'unsupported'

/** Errors are mapped to localized UI messages by their stable code. */
export class AccountCsvImportError extends Error {
  readonly code: AccountCsvImportErrorCode

  constructor(code: AccountCsvImportErrorCode, message: string) {
    super(message)
    this.name = 'AccountCsvImportError'
    this.code = code
  }
}

export interface ImportedAccountCandidate {
  title: string
  website_url: string | null
  account_label: string | null
  login_username: string | null
  login_phone: string | null
  notes: string | null
}

export interface ParsedImportedAccounts {
  /** Human-readable label such as "Chrome / Edge" or "Bitwarden". */
  format: string
  candidates: ImportedAccountCandidate[]
  rowsRead: number
  skippedRows: number
}

export interface AnnotatedImportedAccount extends ImportedAccountCandidate {
  /** True when the account already exists in Subtally or repeats earlier in the file. */
  duplicate: boolean
}

export interface ImportedAccountDedupeRow {
  title: string
  website_url: string | null
  account_label?: string | null
  login_username?: string | null
  login_phone?: string | null
}

const HEADER_ALIASES = {
  title: ['title', 'name'],
  url: ['url', 'website', 'uri', 'loginuri', 'urls', 'webaddress'],
  username: ['username', 'loginusername', 'user', 'login', 'loginname'],
  notes: ['notes', 'note', 'comment', 'comments', 'description'],
  type: ['type', 'itemtype']
} as const

type ImportColumn = keyof typeof HEADER_ALIASES

function normalizeHeader(value: string): string {
  return value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
}

function firstHeaderIndex(headers: string[], aliases: readonly string[]): number {
  for (const alias of aliases) {
    const idx = headers.indexOf(alias)
    if (idx !== -1) return idx
  }
  return -1
}

function detectDelimiter(source: string): string {
  const firstLine = source.split(/\r?\n/, 1)[0] ?? ''
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 }
  let inQuotes = false
  for (const ch of firstLine) {
    if (ch === '"') {
      inQuotes = !inQuotes
      continue
    }
    if (!inQuotes && ch in counts) counts[ch] += 1
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ','
}

/**
 * Minimal RFC-4180-style CSV reader for password-manager exports. It supports
 * quoted cells, escaped quotes, embedded newlines, a BOM and comma/semicolon/tab
 * delimiters.
 */
export function parseCsv(source: string): string[][] {
  const input = source.replace(/^\uFEFF/, '')
  const delimiter = detectDelimiter(input)
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i += 1
      row.push(field)
      field = ''
      rows.push(row)
      row = []
    } else {
      field += ch
    }
  }

  if (inQuotes) {
    throw new AccountCsvImportError('invalid', 'Unterminated quoted field')
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

function trimOrNull(value: string | undefined): string | null {
  const trimmed = (value ?? '').trim()
  return trimmed.length > 0 ? trimmed : null
}

function usableHttpUrl(raw: string | null): string | null {
  if (!raw) return null
  const first = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean)
  if (!first) return null
  const token = first.split(/\s+/)[0]
  if (!token) return null
  const normalized = normalizeWebsiteUrlForStorage(token)
  if (!normalized) return null
  try {
    const url = new URL(normalized)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.hostname ? normalized : null
  } catch {
    return null
  }
}

function splitLoginIdentity(username: string | null): {
  account_label: string | null
  login_username: string | null
} {
  if (!username) return { account_label: null, login_username: null }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username)) {
    return { account_label: username, login_username: null }
  }
  return { account_label: null, login_username: username }
}

function detectPasswordManagerFormat(headers: string[]): string {
  const has = (name: string): boolean => headers.includes(name)
  if (has('loginuri') && has('loginusername')) return 'Bitwarden'
  if (has('httprealm') || has('formactionorigin')) return 'Firefox'
  if (has('group') && has('title') && has('url')) return 'KeePassXC'
  if (has('title') && has('website') && has('username')) return '1Password'
  if (has('name') && has('url') && has('username')) return 'Chrome / Edge'
  return 'CSV'
}

/**
 * Reads common password-manager CSV exports. Password columns are simply not
 * mapped into the returned candidates, so they never reach the database.
 */
export function parseAccountCsv(source: string): ParsedImportedAccounts {
  if (!source.trim()) throw new AccountCsvImportError('empty', 'The CSV file is empty')

  // Some spreadsheet exports begin with a delimiter hint such as `sep=,`.
  const withoutDelimiterHint = source.replace(/^\uFEFF?sep=.\r?\n/i, '')
  let rows: string[][]
  try {
    rows = parseCsv(withoutDelimiterHint)
  } catch (error) {
    if (error instanceof AccountCsvImportError) throw error
    throw new AccountCsvImportError('invalid', 'The CSV file could not be read')
  }

  const headerRow = rows[0]
  if (!headerRow || headerRow.length === 0) {
    throw new AccountCsvImportError('unsupported', 'No header row was found')
  }
  const headers = headerRow.map(normalizeHeader)
  const indexes = Object.fromEntries(
    (Object.keys(HEADER_ALIASES) as ImportColumn[]).map((column) => [
      column,
      firstHeaderIndex(headers, HEADER_ALIASES[column])
    ])
  ) as Record<ImportColumn, number>

  if (indexes.title === -1 && indexes.url === -1) {
    throw new AccountCsvImportError(
      'unsupported',
      'The CSV does not contain a title/name or URL/website column'
    )
  }

  const format = detectPasswordManagerFormat(headers)
  const filterByType = headers.includes('loginuri') && headers.includes('loginusername')
  const dataRows = rows.slice(1)
  const candidates: ImportedAccountCandidate[] = []
  let skippedRows = 0

  for (const row of dataRows) {
    if (row.every((cell) => cell.trim() === '')) continue

    if (filterByType && indexes.type !== -1) {
      const type = (row[indexes.type] ?? '').trim().toLowerCase()
      if (type && type !== 'login') {
        skippedRows += 1
        continue
      }
    }

    const rawTitle = (row[indexes.title] ?? '').trim()
    const websiteUrl = usableHttpUrl(row[indexes.url] ?? '')
    if (!rawTitle && !websiteUrl) {
      skippedRows += 1
      continue
    }

    const title = rawTitle || hostnameNorm(websiteUrl) || 'Imported account'
    const username = trimOrNull(row[indexes.username])
    const identity = splitLoginIdentity(username)
    const notes = trimOrNull(row[indexes.notes])

    candidates.push({
      title,
      website_url: websiteUrl,
      account_label: identity.account_label,
      login_username: identity.login_username,
      login_phone: null,
      notes
    })
  }

  return { format, candidates, rowsRead: dataRows.length, skippedRows }
}

function normalizedIdentities(row: ImportedAccountDedupeRow): string[] {
  return [row.account_label, row.login_username, row.login_phone]
    .map((value) => (value ?? '').trim().toLowerCase())
    .filter((value) => value.length > 0)
}

/**
 * Keys used for duplicate matching. Host+login is preferred; when either side
 * has no login identity, the title participates. This lets a password manager
 * login match an existing account even when its display title differs.
 */
export function importedAccountDedupeKeys(row: ImportedAccountDedupeRow): string[] {
  const host = hostnameNorm(row.website_url)
  const title = normalizeTitle(row.title)
  const identities = [...new Set(normalizedIdentities(row))]
  const keys = new Set<string>()

  if (host && identities.length > 0) {
    for (const identity of identities) keys.add(`host|login|${host}|${identity}`)
  } else if (host) {
    keys.add(`host|title|${host}|${title}`)
  } else if (identities.length > 0) {
    for (const identity of identities) keys.add(`title|login|${title}|${identity}`)
  } else {
    keys.add(`title|${title}`)
  }
  return [...keys]
}

/** Marks candidates that already exist or repeat earlier in the same export. */
export function annotateImportedAccounts(
  candidates: ImportedAccountCandidate[],
  existing: ImportedAccountDedupeRow[]
): AnnotatedImportedAccount[] {
  const existingKeys = new Set(existing.flatMap(importedAccountDedupeKeys))
  const seenKeys = new Set<string>()
  return candidates.map((candidate) => {
    const keys = importedAccountDedupeKeys(candidate)
    const duplicate = keys.some((key) => existingKeys.has(key) || seenKeys.has(key))
    for (const key of keys) seenKeys.add(key)
    return { ...candidate, duplicate }
  })
}

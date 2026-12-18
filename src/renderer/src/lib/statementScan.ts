import { parseCsv } from './accountCsvImport'
import { hostnameNorm } from './subscriptionSimilarity'

export type StatementCsvErrorCode = 'empty' | 'invalid' | 'unsupported'

export class StatementCsvError extends Error {
  readonly code: StatementCsvErrorCode

  constructor(code: StatementCsvErrorCode, message: string) {
    super(message)
    this.name = 'StatementCsvError'
    this.code = code
  }
}

export type RecurringPeriod =
  'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly'

export interface StatementTransaction {
  date: string
  description: string
  amount: number
  currency: string | null
}

export interface StatementScanParse {
  transactions: StatementTransaction[]
  rowsRead: number
  skippedRows: number
}

export interface StatementAccountRef {
  id: number
  title: string
  website_url?: string | null
}

export interface RecurringCharge {
  key: string
  merchant: string
  occurrences: number
  amount: number
  currency: string | null
  period: RecurringPeriod
  firstDate: string
  lastDate: string
  matchedAccountId: number | null
  matchedAccountTitle: string | null
}

const HEADER_ALIASES = {
  date: [
    'date',
    'transactiondate',
    'transdate',
    'posteddate',
    'postingdate',
    'bookingdate',
    'bookeddate',
    'valuedate',
    'operationdate',
    'effectivedate',
    'issuedate'
  ],
  description: [
    'description',
    'merchant',
    'payee',
    'narrative',
    'details',
    'detail',
    'memo',
    'reference',
    'transactiondescription',
    'counterparty',
    'name',
    'particulars'
  ],
  amount: ['amount', 'transactionamount', 'amountcharged', 'value', 'total'],
  debit: ['debit', 'debitamount', 'withdrawal', 'withdrawals', 'moneyout', 'outflow', 'charges'],
  credit: ['credit', 'creditamount', 'deposit', 'deposits', 'moneyin', 'inflow'],
  type: ['type', 'transactiontype', 'drcr', 'debitcredit', 'debitcreditindicator', 'crdr'],
  currency: ['currency', 'currencycode', 'ccy', 'curr']
} as const

type StatementColumn = keyof typeof HEADER_ALIASES

const PERIOD_RANGES: Array<[RecurringPeriod, number, number]> = [
  ['weekly', 5, 9],
  ['biweekly', 11, 18],
  ['monthly', 25, 37],
  ['quarterly', 80, 100],
  ['semiannual', 170, 198],
  ['yearly', 350, 400]
]

const NOISE_TOKENS = new Set([
  'pos',
  'purchase',
  'payment',
  'card',
  'debit',
  'credit',
  'visa',
  'mastercard',
  'amex',
  'online',
  'www',
  'com',
  'net',
  'org',
  'co',
  'inc',
  'llc',
  'ltd',
  'intl',
  'international',
  'the',
  'us'
])

function normalizeHeader(value: string): string {
  return value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
}

function firstHeaderIndex(headers: string[], aliases: readonly string[]): number {
  for (const alias of aliases) {
    const index = headers.indexOf(alias)
    if (index !== -1) return index
  }
  return -1
}

function parseDateParts(raw: string): { a: number; b: number; year: number } | null {
  const text = raw.trim()
  const yearFirst = /^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?:\D|$)/.exec(text)
  if (yearFirst) {
    return { year: Number(yearFirst[1]), a: Number(yearFirst[2]), b: Number(yearFirst[3]) }
  }
  const dayMonth = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})(?:\D|$)/.exec(text)
  if (!dayMonth) return null
  let year = Number(dayMonth[3])
  if (year < 100) year += year < 70 ? 2000 : 1900
  return { year, a: Number(dayMonth[1]), b: Number(dayMonth[2]) }
}

function isoFromParts(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${year}-${pad(month)}-${pad(day)}`
}

function parseStatementDate(raw: string, preferred: 'dmy' | 'mdy'): string | null {
  if (/^\d{4}/.test(raw.trim())) {
    const yearFirst = /^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?:\D|$)/.exec(raw.trim())
    if (!yearFirst) return null
    return isoFromParts(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3]))
  }
  const parts = parseDateParts(raw)
  if (!parts) return null
  const { a, b } = parts
  if (a > 12 && b > 12) return null
  let month: number
  let day: number
  if (a > 12) {
    day = a
    month = b
  } else if (b > 12) {
    month = a
    day = b
  } else if (preferred === 'mdy') {
    month = a
    day = b
  } else {
    day = a
    month = b
  }
  return isoFromParts(parts.year, month, day)
}

function parseStatementAmount(raw: string): number | null {
  let value = raw.trim()
  if (!value) return null
  value = value.replace(/[^\d.,()+-]/g, '')
  if (!value) return null
  if (value.includes('(') && value.includes(')')) {
    value = value.replace(/[()]/g, '')
  }
  value = value.replace(/[()]/g, '').replace(/[+-]/g, '')
  if (!value) return null
  const lastDot = value.lastIndexOf('.')
  const lastComma = value.lastIndexOf(',')
  if (lastDot !== -1 && lastComma !== -1) {
    value =
      lastDot > lastComma ? value.replace(/,/g, '') : value.replace(/\./g, '').replace(/,/g, '.')
  } else if (lastComma !== -1) {
    const parts = value.split(',')
    value = parts.length === 2 && parts[1]?.length === 2 ? parts.join('.') : value.replace(/,/g, '')
  } else if (lastDot !== -1) {
    const parts = value.split('.')
    if (parts.length > 2) {
      value = parts.slice(0, -1).join('') + '.' + (parts[parts.length - 1] ?? '')
    }
  }
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed === 0) return null
  return Math.abs(parsed)
}

function merchantTokens(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 1 && !/^\d+$/.test(token) && !NOISE_TOKENS.has(token))
}

function groupKey(description: string): string {
  return merchantTokens(description).join(' ')
}

function isCreditIndicator(value: string): boolean {
  const normalized = value.trim().toLowerCase()
  return (
    normalized === 'c' ||
    normalized === 'cr' ||
    normalized === 'credit' ||
    normalized === 'deposit' ||
    normalized === 'refund' ||
    normalized === 'reversal'
  )
}

/** Parses a bank or card statement CSV into dated transactions. */
export function parseStatementCsv(source: string): StatementScanParse {
  if (!source.trim()) throw new StatementCsvError('empty', 'The CSV file is empty')
  let rows: string[][]
  try {
    rows = parseCsv(source.replace(/^\uFEFF?sep=.\r?\n/i, ''))
  } catch {
    throw new StatementCsvError('invalid', 'The CSV file could not be read')
  }
  const headerRow = rows[0]
  if (!headerRow || headerRow.length === 0) {
    throw new StatementCsvError('unsupported', 'No header row was found')
  }
  const headers = headerRow.map(normalizeHeader)
  const indexes = Object.fromEntries(
    (Object.keys(HEADER_ALIASES) as StatementColumn[]).map((column) => [
      column,
      firstHeaderIndex(headers, HEADER_ALIASES[column])
    ])
  ) as Record<StatementColumn, number>

  const hasAmountSource = indexes.amount !== -1 || indexes.debit !== -1
  if (indexes.date === -1 || indexes.description === -1 || !hasAmountSource) {
    throw new StatementCsvError(
      'unsupported',
      'The CSV needs date, description, and amount or debit columns'
    )
  }

  const dataRows = rows.slice(1)
  const dateOrderSignals = dataRows
    .map((row) => parseDateParts(row[indexes.date] ?? ''))
    .filter((parts): parts is { a: number; b: number; year: number } => parts != null)
  const hasDayFirstSignal = dateOrderSignals.some((parts) => parts.a > 12)
  const hasMonthFirstSignal = dateOrderSignals.some((parts) => parts.b > 12)
  const preferredOrder: 'dmy' | 'mdy' = hasMonthFirstSignal && !hasDayFirstSignal ? 'mdy' : 'dmy'

  const debitHasValues =
    indexes.debit !== -1 && dataRows.some((row) => (row[indexes.debit] ?? '').trim() !== '')
  const useDebit = debitHasValues
  const hasTypeFilter = indexes.type !== -1
  const transactions: StatementTransaction[] = []
  let skippedRows = 0

  for (const row of dataRows) {
    if (row.every((cell) => cell.trim() === '')) continue
    if (hasTypeFilter && isCreditIndicator(row[indexes.type] ?? '')) {
      skippedRows += 1
      continue
    }
    const date = parseStatementDate(row[indexes.date] ?? '', preferredOrder)
    const description = (row[indexes.description] ?? '').trim()
    const amount = parseStatementAmount(
      useDebit ? (row[indexes.debit] ?? '') : (row[indexes.amount] ?? '')
    )
    if (!date || !description || amount == null) {
      skippedRows += 1
      continue
    }
    const currencyRaw =
      indexes.currency !== -1 ? (row[indexes.currency] ?? '').trim().toUpperCase() : ''
    transactions.push({
      date,
      description,
      amount,
      currency: /^[A-Z]{3}$/.test(currencyRaw) ? currencyRaw : null
    })
  }

  return { transactions, rowsRead: dataRows.length, skippedRows }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

function isoDateToUtc(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

function periodForGap(days: number): RecurringPeriod | null {
  for (const [period, min, max] of PERIOD_RANGES) {
    if (days >= min && days <= max) return period
  }
  return null
}

function accountTokens(account: StatementAccountRef): Set<string> {
  const tokens = new Set<string>(merchantTokens(account.title))
  const host = hostnameNorm(account.website_url ?? '')
  if (host) {
    for (const token of merchantTokens(host)) tokens.add(token)
    for (const label of host.replace(/^www\./i, '').split('.')) {
      for (const token of merchantTokens(label)) tokens.add(token)
    }
  }
  return tokens
}

function findMatchedAccount(
  key: string,
  accounts: Array<{ account: StatementAccountRef; tokens: Set<string> }>
): StatementAccountRef | null {
  const tokens = new Set(key.split(' ').filter(Boolean))
  for (const { account, tokens: accountTokenSet } of accounts) {
    for (const token of accountTokenSet) {
      if (tokens.has(token)) return account
    }
  }
  return null
}

/**
 * Groups transactions by merchant and keeps regular, amount-consistent repeats.
 * The output is advisory: a repeated merchant can still be a bill or a habit.
 */
export function detectRecurringCharges(
  transactions: StatementTransaction[],
  accounts: StatementAccountRef[] = []
): RecurringCharge[] {
  const grouped = new Map<string, StatementTransaction[]>()
  for (const transaction of transactions) {
    const key = groupKey(transaction.description)
    if (!key) continue
    const list = grouped.get(key) ?? []
    list.push(transaction)
    grouped.set(key, list)
  }

  const accountMatchList = accounts.map((account) => ({
    account,
    tokens: accountTokens(account)
  }))
  const results: RecurringCharge[] = []

  for (const [key, group] of grouped) {
    if (group.length < 2) continue
    const allAmounts = group.map((row) => row.amount)
    const typicalAmount = median(allAmounts)
    const inliers = group.filter(
      (row) => Math.abs(row.amount - typicalAmount) <= typicalAmount * 0.3
    )
    if (inliers.length < 2) continue
    inliers.sort(
      (a, b) => a.date.localeCompare(b.date) || a.description.localeCompare(b.description)
    )
    const timestamps = inliers.map((row) => isoDateToUtc(row.date))
    if (timestamps.some((value) => value == null)) continue
    const gaps: number[] = []
    for (let i = 1; i < timestamps.length; i += 1) {
      gaps.push((timestamps[i]! - timestamps[i - 1]!) / 86_400_000)
    }
    const period = periodForGap(median(gaps))
    if (!period) continue
    const matched = findMatchedAccount(key, accountMatchList)
    const currencies = new Set(inliers.map((row) => row.currency).filter(Boolean))
    const currency = currencies.size === 1 ? ([...currencies][0] ?? null) : null
    results.push({
      key,
      merchant: inliers[inliers.length - 1]?.description ?? key,
      occurrences: inliers.length,
      amount: median(inliers.map((row) => row.amount)),
      currency,
      period,
      firstDate: inliers[0]?.date ?? '',
      lastDate: inliers[inliers.length - 1]?.date ?? '',
      matchedAccountId: matched?.id ?? null,
      matchedAccountTitle: matched?.title ?? null
    })
  }

  const periodRank: Record<RecurringPeriod, number> = {
    weekly: 0,
    biweekly: 1,
    monthly: 2,
    quarterly: 3,
    semiannual: 4,
    yearly: 5
  }
  return results.sort(
    (a, b) =>
      Number(a.matchedAccountId != null) - Number(b.matchedAccountId != null) ||
      periodRank[a.period] - periodRank[b.period] ||
      b.amount - a.amount ||
      a.merchant.localeCompare(b.merchant)
  )
}

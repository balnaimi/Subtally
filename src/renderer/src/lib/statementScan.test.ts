import { describe, expect, it } from 'vitest'
import {
  detectRecurringCharges,
  parseStatementCsv,
  StatementCsvError,
  type StatementTransaction
} from './statementScan'

describe('parseStatementCsv', () => {
  it('reads dates, abs amounts and merchant descriptions', () => {
    const parsed = parseStatementCsv(
      'Date,Description,Amount\n' +
        '05/01/2026,NETFLIX.COM 1234,-49.00\n' +
        '06/02/2026,NETFLIX.COM 5678,"(49.00)"\n' +
        ',Blank date,10\n'
    )
    expect(parsed.rowsRead).toBe(3)
    expect(parsed.skippedRows).toBe(1)
    expect(parsed.transactions).toEqual([
      { date: '2026-01-05', description: 'NETFLIX.COM 1234', amount: 49, currency: null },
      { date: '2026-02-06', description: 'NETFLIX.COM 5678', amount: 49, currency: null }
    ])
  })

  it('uses debit rows only when a debit and credit column are present', () => {
    const parsed = parseStatementCsv(
      'Date,Description,Debit,Credit\n' +
        '2026-01-05,NETFLIX,49.00,\n' +
        '2026-02-05,NETFLIX,49.00,\n' +
        '2026-02-07,REFUND,,49.00\n'
    )
    expect(parsed.transactions).toHaveLength(2)
    expect(parsed.skippedRows).toBe(1)
  })

  it('ignores credit transactions when a type column says so', () => {
    const parsed = parseStatementCsv(
      'Date,Description,Amount,Type\n' +
        '2026-01-05,NETFLIX,49.00,Debit\n' +
        '2026-02-05,NETFLIX,49.00,Debit\n' +
        '2026-02-07,REFUND,49.00,Credit\n'
    )
    expect(parsed.transactions.map((row) => row.description)).toEqual(['NETFLIX', 'NETFLIX'])
  })

  it('rejects files without the required columns', () => {
    expect(() => parseStatementCsv('merchant,date\nA,2026-01-01')).toThrow(StatementCsvError)
    try {
      parseStatementCsv('merchant,date\nA,2026-01-01')
    } catch (error) {
      expect((error as StatementCsvError).code).toBe('unsupported')
    }
  })
})

describe('detectRecurringCharges', () => {
  const transactions: StatementTransaction[] = [
    { date: '2026-01-05', description: 'NETFLIX.COM 1234', amount: 49, currency: 'QAR' },
    { date: '2026-02-05', description: 'NETFLIX.COM 5678', amount: 49, currency: 'QAR' },
    { date: '2026-03-05', description: 'NETFLIX.COM 7890', amount: 49, currency: 'QAR' },
    { date: '2026-01-15', description: 'GROCERY STORE', amount: 120, currency: 'QAR' },
    { date: '2026-02-20', description: 'GROCERY STORE', amount: 310, currency: 'QAR' },
    { date: '2026-01-01', description: 'ANNUAL TOOL', amount: 500, currency: 'QAR' },
    { date: '2027-01-01', description: 'ANNUAL TOOL', amount: 500, currency: 'QAR' }
  ]

  it('finds regular, amount-consistent repeats and attaches a possible match', () => {
    const recurring = detectRecurringCharges(transactions, [
      { id: 7, title: 'Netflix', website_url: 'https://netflix.com' }
    ])

    const netflix = recurring.find((row) => row.key === 'netflix')
    expect(netflix).toMatchObject({
      period: 'monthly',
      occurrences: 3,
      amount: 49,
      currency: 'QAR',
      matchedAccountId: 7,
      matchedAccountTitle: 'Netflix'
    })
    expect(recurring.every((row) => row.merchant !== 'GROCERY STORE')).toBe(true)
    expect(recurring.some((row) => row.key === 'annual tool')).toBe(true)
  })
})

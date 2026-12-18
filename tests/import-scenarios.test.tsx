// @vitest-environment jsdom
/**
 * Import / export scenario tests.
 *
 * Covers the backup round trip at the data layer (real `src/main/backup.ts`
 * against a database migrated with the app's real schema) and the import dialog
 * UI (strategy selection, duplicate policy, preview reporting) plus import
 * validation and the merge engine.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  applyBackupImport,
  buildBackupPayloadFromDatabase,
  buildImportPreview,
  parseBackupJson,
  BACKUP_EXPORT_VERSION,
  type BackupPayload
} from '../src/main/backup'
import { ImportBackupDialog } from '../src/renderer/src/components/ImportBackupDialog'
import type { BackupImportPreview } from '../src/renderer/src/types/backupIPC'
import { formatDate } from '../src/shared/format'
import { NON_EXPORTABLE_SETTINGS_KEYS, PIN_ENABLED_KEY } from '../src/shared/settingsKeys'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'

vi.mock('electron', () => ({
  app: { getVersion: () => '9.9.9-test' },
  dialog: {},
  ipcMain: { handle: vi.fn() }
}))

const NOW = '2026-06-07T12:00:00.000Z'
const FILE_PATH = '/tmp/subtally-backup.json'

let db: TestDb

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
})

afterEach(() => {
  cleanup()
  db.close()
})

// --- helpers ---------------------------------------------------------------

function countRows(table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n
}

function getSubscription(id: number): Record<string, unknown> | undefined {
  return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(id) as
    Record<string, unknown> | undefined
}

/** Fill every table the export is supposed to carry, plus local-only PIN settings. */
function seedFullDatabase(): void {
  db.prepare(`INSERT INTO categories (id, name, sort_order) VALUES (1, 'Entertainment', 0)`).run()
  db.prepare(`INSERT INTO currencies (code, sort_order) VALUES ('QAR', 0), ('USD', 1)`).run()
  db.prepare(
    `INSERT INTO credit_cards (id, brand, last4, exp_month, exp_year, description, created_at, updated_at)
     VALUES (1, 'visa', '4242', 12, 2028, 'Primary card', ?, ?)`
  ).run(NOW, NOW)
  db.prepare(
    `INSERT INTO wallet_methods (id, service_code, account_text, linked_card_id, created_at, updated_at)
     VALUES (1, 'apple_pay', 'user@mail.com', 1, ?, ?)`
  ).run(NOW, NOW)
  db.prepare(
    `INSERT INTO subscriptions (
       id, title, notes, website_url, category_id, billing_model, interval_unit, interval_months,
       interval_count, auto_renew, amount_original, currency_code, amount_qar_snapshot, fx_rate_used,
       fx_quote_at, start_date, next_due_date, end_date, is_domain, tags, credit_card_id,
       wallet_method_id, account_label, cancelled_at, trial_ends_on, renewal_cancelled,
       platform_type, login_username, login_phone, recovery_contact, recovery_contact_kind,
       is_pinned, created_at, updated_at
     ) VALUES (
       1, 'Netflix', 'Family plan', 'https://www.netflix.com', 1, 'recurring', 'month', NULL,
       1, 1, 50, 'QAR', 50, 1,
       ?, '2025-01-01', '2026-07-01', NULL, 0, 'work, family', 1,
       1, 'family@mail.com', NULL, '2026-08-01', 0,
       'website', 'family', NULL, NULL, NULL,
       1, ?, ?
     )`
  ).run(NOW, NOW, NOW)
  db.prepare(
    `INSERT INTO payment_events (id, subscription_id, paid_at, amount_original, currency, amount_qar, renewal_years, renewal_step_count, note)
     VALUES (1, 1, '2026-06-01', 50, 'QAR', 50, NULL, NULL, 'Monthly payment')`
  ).run()
  db.prepare(
    `INSERT INTO tags (id, name, sort_order) VALUES (1, 'work', 0), (2, 'family', 1)`
  ).run()
  db.prepare(
    `INSERT INTO subscription_audit_log (id, subscription_id, field_name, old_value, new_value, changed_at)
     VALUES (1, 1, 'amount_original', '40', '50', ?)`
  ).run(NOW)
  db.prepare(
    `INSERT INTO attachments (id, subscription_id, file_name, mime_type, size_bytes, data_base64, created_at)
     VALUES (1, 1, 'receipt.pdf', 'application/pdf', 4, 'JVBERi0=', ?)`
  ).run(NOW)
  db.prepare(
    `INSERT INTO settings (key, value) VALUES
       ('primary_currency', 'QAR'),
       ('reminders_enabled', '1'),
       ('pin_enabled', '1'),
       ('app_pin_salt', 'salt-value'),
       ('app_pin_hash', 'hash-value')`
  ).run()
}

/** Minimal English i18next-style interpolation for the keys used by the dialog. */
function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => String(vars[key] ?? ''))
}

/** English i18next plural key for a `_one` / `_other` pair. */
function plural(labelKey: string, count: number): string {
  return interpolate(text(`${labelKey}_${count === 1 ? 'one' : 'other'}`), { count })
}

function fileCountsLine(preview: BackupImportPreview): string {
  const c = preview.counts.file
  const parts = [
    plural('backup.fileSubs', c.subscriptions),
    plural('backup.filePays', c.payment_events),
    plural('backup.fileCats', c.categories),
    plural('backup.fileCards', c.credit_cards),
    plural('backup.fileWallets', c.wallet_methods)
  ].join(text('common.listSeparator'))
  return interpolate(text('backup.previewFileCounts'), { parts })
}

/** A hand-built preview DTO with non-zero conflicts and one similar account. */
function preparedPreview(): BackupImportPreview {
  return {
    filePath: FILE_PATH,
    exportVersion: 9,
    exportScope: 'full',
    exportedAt: NOW,
    backupAppVersion: '4.45.0',
    deviceLabel: 'Home PC',
    counts: {
      db: {
        subscriptions: 2,
        payment_events: 1,
        categories: 1,
        credit_cards: 1,
        wallet_methods: 1
      },
      file: {
        subscriptions: 3,
        payment_events: 2,
        categories: 2,
        credit_cards: 1,
        wallet_methods: 1
      }
    },
    idConflicts: {
      subscriptions: 1,
      categories: 0,
      credit_cards: 0,
      wallet_methods: 0,
      payment_events: 1
    },
    similarSubscriptions: [
      { importId: 4, localId: 2, importTitle: 'Netflix', localTitle: 'Netflix' }
    ],
    similarTruncated: false
  }
}

function renderDialog(overrides: Partial<BackupImportPreview> = {}) {
  const onConfirm = vi.fn()
  const onClose = vi.fn()
  renderWithProviders(
    <ImportBackupDialog
      open
      preview={{ ...preparedPreview(), ...overrides }}
      applying={false}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  )
  return { onConfirm, onClose }
}

// --- scenario 1: data-layer round trip -------------------------------------

describe('scenario 1: export → import round trip (real schema)', () => {
  it('exports tags, the audit log and attachments (v10) and never carries PIN settings', () => {
    seedFullDatabase()
    const payload = buildBackupPayloadFromDatabase(db, 'full')

    expect(payload.exportVersion).toBe(BACKUP_EXPORT_VERSION)
    expect(BACKUP_EXPORT_VERSION).toBe(10)
    expect(payload.exportScope).toBe('full')

    // v9 additions.
    const tags = (payload.tags ?? []) as Array<{ name: string }>
    expect(tags.map((t) => t.name)).toEqual(['work', 'family'])
    expect(payload.subscription_audit_log).toHaveLength(1)
    const audit = payload.subscription_audit_log?.[0] as Record<string, unknown>
    expect(audit.field_name).toBe('amount_original')
    expect(audit.old_value).toBe('40')
    expect(audit.new_value).toBe('50')
    const attachments = payload.attachments as Array<{ file_name: string }>
    expect(attachments.map((a) => a.file_name)).toEqual(['receipt.pdf'])

    // PIN material is device-local and must never leave the machine.
    const settingsKeys = (payload.settings as Array<{ key: string }>).map((s) => s.key)
    for (const nonExportable of NON_EXPORTABLE_SETTINGS_KEYS) {
      expect(settingsKeys).not.toContain(nonExportable)
    }
    const serialized = JSON.stringify(payload)
    expect(serialized).not.toContain(PIN_ENABLED_KEY)
    expect(serialized).not.toContain('app_pin_hash')
    expect(serialized).not.toContain('app_pin_salt')
  })

  it('replace restores subscriptions, payments, tags and settings after the database is overwritten', () => {
    seedFullDatabase()
    const payload = buildBackupPayloadFromDatabase(db, 'full')

    // Mutate the database: wipe the exported tables and leave a stray row behind.
    db.prepare('DELETE FROM subscription_audit_log').run()
    db.prepare('DELETE FROM tags').run()
    db.prepare('DELETE FROM payment_events').run()
    db.prepare('DELETE FROM subscriptions').run()
    db.prepare(
      `INSERT INTO subscriptions (id, title, billing_model, amount_original, currency_code, interval_count, auto_renew, is_domain, created_at, updated_at)
       VALUES (99, 'Stray', 'one_time', 1, 'USD', 1, 0, 0, ?, ?)`
    ).run(NOW, NOW)
    expect(countRows('subscriptions')).toBe(1)

    // The full payload now imports, audit history included.
    applyBackupImport(db, payload, {
      strategy: 'replace',
      onDuplicateId: 'keep_local',
      onSimilarSubscription: 'keep_both'
    })

    expect(countRows('subscriptions')).toBe(1)
    expect(countRows('payment_events')).toBe(1)
    expect(countRows('subscription_audit_log')).toBe(1)
    expect(countRows('attachments')).toBe(1)
    expect(
      db.prepare('SELECT subscription_id, file_name, data_base64 FROM attachments').get()
    ).toEqual({
      subscription_id: 1,
      file_name: 'receipt.pdf',
      data_base64: 'JVBERi0='
    })

    const sub = getSubscription(1) as Record<string, unknown>
    expect(sub.title).toBe('Netflix')
    expect(sub.tags).toBe('work, family')
    expect(sub.account_label).toBe('family@mail.com')
    expect(sub.trial_ends_on).toBe('2026-08-01')
    expect(sub.is_pinned).toBe(1)

    const tagNames = (
      db.prepare('SELECT name FROM tags ORDER BY sort_order, id').all() as Array<{ name: string }>
    ).map((t) => t.name)
    expect(tagNames).toEqual(['work', 'family'])

    // The PIN belongs to this installation and survives a replace restore.
    const pin = db.prepare('SELECT value FROM settings WHERE key = ?').get(PIN_ENABLED_KEY) as
      { value: string } | undefined
    expect(pin?.value).toBe('1')
    const reminders = db
      .prepare("SELECT value FROM settings WHERE key = 'reminders_enabled'")
      .get() as { value: string }
    expect(reminders.value).toBe('1')
  })
})

// --- scenario 2 + 3: dialog UI ---------------------------------------------

describe('scenario 2: replace vs merge through the import dialog', () => {
  it('defaults to replace and confirms with the default duplicate policy', async () => {
    const user = userEvent.setup()
    const { onConfirm } = renderDialog()

    const replace = screen.getByRole('radio', {
      name: new RegExp(text('backup.strategyReplace'))
    }) as HTMLInputElement
    const merge = screen.getByRole('radio', {
      name: new RegExp(text('backup.strategyMerge'))
    }) as HTMLInputElement
    expect(replace.checked).toBe(true)
    expect(merge.checked).toBe(false)
    // Duplicate policy only exists for merge.
    expect(screen.queryByRole('radio', { name: text('backup.duplicateKeepLocal') })).toBeNull()

    await user.click(screen.getByRole('button', { name: text('backup.restoreConfirmButton') }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith(FILE_PATH, {
      strategy: 'replace',
      onDuplicateId: 'keep_local'
    })
  })

  it('reveals the duplicate policy for merge, swaps the warning, and confirms the chosen policy', async () => {
    const user = userEvent.setup()
    const { onConfirm } = renderDialog()

    expect(screen.getByText(text('backup.restoreWarningBody'))).toBeTruthy()
    expect(screen.queryByText(text('backup.mergeWarningBody'))).toBeNull()
    expect(screen.queryByRole('radio', { name: text('backup.duplicateKeepLocal') })).toBeNull()

    await user.click(screen.getByRole('radio', { name: new RegExp(text('backup.strategyMerge')) }))

    const keepLocal = screen.getByRole('radio', {
      name: text('backup.duplicateKeepLocal')
    }) as HTMLInputElement
    const preferImport = screen.getByRole('radio', {
      name: text('backup.duplicatePreferImport')
    }) as HTMLInputElement
    expect(keepLocal.checked).toBe(true)
    expect(screen.getByText(text('backup.mergeWarningBody'))).toBeTruthy()
    expect(screen.queryByText(text('backup.restoreWarningBody'))).toBeNull()

    await user.click(preferImport)
    expect(preferImport.checked).toBe(true)
    expect(keepLocal.checked).toBe(false)

    await user.click(screen.getByRole('button', { name: text('backup.restoreConfirmButton') }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith(FILE_PATH, {
      strategy: 'merge',
      onDuplicateId: 'prefer_import'
    })
  })
})

describe('scenario 3: import preview reporting', () => {
  it('reports the file path, export metadata and a non-zero overlap summary', () => {
    // A local database with one subscription and one payment so the file both
    // reuses an id and looks like an existing account.
    db.prepare(`INSERT INTO categories (id, name, sort_order) VALUES (1, 'Streaming', 0)`).run()
    db.prepare(
      `INSERT INTO subscriptions (id, title, website_url, billing_model, amount_original, currency_code, interval_count, auto_renew, is_domain, created_at, updated_at)
       VALUES (1, 'Netflix', 'https://www.netflix.com', 'recurring', 50, 'QAR', 1, 1, 0, ?, ?)`
    ).run(NOW, NOW)
    db.prepare(
      `INSERT INTO payment_events (id, subscription_id, paid_at, amount_original, currency, amount_qar)
       VALUES (1, 1, '2026-06-01', 50, 'QAR', 50)`
    ).run()

    const imported: BackupPayload = {
      exportVersion: 9,
      exportScope: 'full',
      exportedAt: NOW,
      appVersion: '4.45.0',
      deviceLabel: 'Home PC',
      categories: [{ id: 1, name: 'Streaming', sort_order: 0 }],
      currencies: [],
      credit_cards: [],
      wallet_methods: [],
      settings: [],
      tags: [],
      subscription_audit_log: [],
      subscriptions: [
        {
          id: 1,
          title: 'Netflix',
          website_url: 'https://www.netflix.com',
          billing_model: 'recurring',
          amount_original: 50,
          currency_code: 'QAR',
          interval_count: 1,
          auto_renew: 1,
          is_domain: 0,
          created_at: NOW,
          updated_at: NOW
        },
        {
          id: 2,
          title: 'Netflix',
          website_url: 'https://www.netflix.com',
          billing_model: 'recurring',
          amount_original: 50,
          currency_code: 'QAR',
          interval_count: 1,
          auto_renew: 1,
          is_domain: 0,
          created_at: NOW,
          updated_at: NOW
        }
      ],
      payment_events: [{ id: 1, subscription_id: 1, paid_at: '2026-01-01' }]
    }

    const preview = buildImportPreview(db, FILE_PATH, imported)
    // The preview must genuinely report the overlap the UI renders.
    expect(preview.idConflicts.subscriptions).toBe(1)
    expect(preview.idConflicts.payment_events).toBe(1)
    expect(preview.idConflicts.categories).toBe(1)
    expect(preview.similarSubscriptions).toEqual([
      { importId: 2, localId: 1, importTitle: 'Netflix', localTitle: 'Netflix' }
    ])

    renderWithProviders(
      <ImportBackupDialog
        open
        preview={preview}
        applying={false}
        onClose={() => {}}
        onConfirm={() => {}}
      />
    )

    expect(screen.getByText(FILE_PATH)).toBeTruthy()
    expect(screen.getByText(fileCountsLine(preview))).toBeTruthy()
    expect(
      screen.getByText(
        interpolate(text('backup.previewExportMeta'), {
          v: preview.exportVersion,
          app: preview.backupAppVersion,
          when: formatDate(preview.exportedAt, 'en')
        })
      )
    ).toBeTruthy()
    expect(
      screen.getByText(interpolate(text('backup.previewDeviceLabel'), { device: 'Home PC' }))
    ).toBeTruthy()

    const conflicts = preview.idConflicts.subscriptions + preview.idConflicts.payment_events
    const similar = preview.similarSubscriptions.length
    expect(conflicts).toBe(2)
    expect(similar).toBe(1)
    expect(
      screen.getByText(interpolate(text('backup.previewOverlap'), { conflicts, similar }))
    ).toBeTruthy()
  })
})

// --- scenario 4: validation ------------------------------------------------

describe('scenario 4: import validation', () => {
  it('rejects malformed JSON and structurally invalid payloads instead of returning a partial backup', () => {
    expect(() => parseBackupJson('{')).toThrow(/Invalid backup JSON/)
    expect(() => parseBackupJson('null')).toThrow(/Invalid backup file/)

    // A well-formed JSON object that is missing a required collection must not
    // come back as a partially-filled payload.
    expect(() =>
      parseBackupJson(
        JSON.stringify({ exportVersion: 9, categories: [], payment_events: [], settings: [] })
      )
    ).toThrow('Invalid backup: subscriptions')
    expect(() =>
      parseBackupJson(
        JSON.stringify({
          exportVersion: 9,
          categories: {},
          subscriptions: [],
          payment_events: [],
          settings: []
        })
      )
    ).toThrow('Invalid backup: categories')
    expect(() =>
      parseBackupJson(
        JSON.stringify({
          exportVersion: 9,
          categories: [],
          subscriptions: [],
          payment_events: 'nope',
          settings: []
        })
      )
    ).toThrow('Invalid backup: payment_events')
  })

  it('rejects an unsupported exportVersion', () => {
    expect(() =>
      parseBackupJson(
        JSON.stringify({
          exportVersion: 99,
          categories: [],
          subscriptions: [],
          payment_events: [],
          settings: []
        })
      )
    ).toThrow('Unsupported backup version: 99')
    expect(() => parseBackupJson('{}')).toThrow(/Unsupported backup version/)
  })

  it('accepts a well-formed v9 payload and fills in optional collections', () => {
    const parsed = parseBackupJson(
      JSON.stringify({
        exportVersion: 9,
        exportedAt: NOW,
        appVersion: '4.45.0',
        categories: [],
        subscriptions: [],
        payment_events: [],
        settings: []
      })
    )
    expect(parsed.exportVersion).toBe(9)
    expect(parsed.tags).toEqual([])
    expect(parsed.subscription_audit_log).toEqual([])
    expect(parsed.currencies).toEqual([])
  })
})

// --- scenario 5: merge engine ----------------------------------------------

/** Payload with one row that collides with local id 1 and one brand-new row. */
function mergePayload(): BackupPayload {
  return {
    exportVersion: 9,
    exportScope: 'full',
    exportedAt: NOW,
    appVersion: '9.9.9-test',
    categories: [],
    currencies: [],
    credit_cards: [],
    wallet_methods: [],
    settings: [],
    tags: [],
    subscription_audit_log: [],
    subscriptions: [
      {
        id: 1,
        title: 'Imported Netflix',
        billing_model: 'recurring',
        interval_unit: 'month',
        interval_count: 1,
        auto_renew: 1,
        amount_original: 99,
        currency_code: 'USD',
        is_domain: 0,
        tags: 'imported',
        account_label: 'imported@mail.com',
        created_at: NOW,
        updated_at: NOW
      },
      {
        id: 2,
        title: 'Brand New',
        billing_model: 'one_time',
        interval_count: 1,
        auto_renew: 0,
        amount_original: 5,
        currency_code: 'QAR',
        is_domain: 0,
        created_at: NOW,
        updated_at: NOW
      }
    ],
    payment_events: []
  }
}

function seedLocalSubscription(): void {
  db.prepare(
    `INSERT INTO subscriptions (id, title, billing_model, amount_original, currency_code, interval_count, auto_renew, is_domain, account_label, created_at, updated_at)
     VALUES (1, 'Local Vault', 'one_time', 10, 'QAR', 1, 0, 0, 'local@mail.com', ?, ?)`
  ).run(NOW, NOW)
}

describe('scenario 5: merge engine behaviour', () => {
  it("keep_local keeps the local row and still adds the imported row's new id", () => {
    seedLocalSubscription()

    applyBackupImport(db, mergePayload(), {
      strategy: 'merge',
      onDuplicateId: 'keep_local',
      onSimilarSubscription: 'keep_both'
    })

    const local = getSubscription(1) as Record<string, unknown>
    expect(local.title).toBe('Local Vault')
    expect(local.amount_original).toBe(10)
    expect(local.account_label).toBe('local@mail.com')

    const added = getSubscription(2) as Record<string, unknown>
    expect(added.title).toBe('Brand New')
    expect(countRows('subscriptions')).toBe(2)
  })

  it('prefer_import overwrites the duplicate and still adds the new row', () => {
    seedLocalSubscription()

    applyBackupImport(db, mergePayload(), {
      strategy: 'merge',
      onDuplicateId: 'prefer_import',
      onSimilarSubscription: 'keep_both'
    })

    const imported = getSubscription(1) as Record<string, unknown>
    expect(imported.title).toBe('Imported Netflix')
    expect(imported.amount_original).toBe(99)
    expect(imported.account_label).toBe('imported@mail.com')
    expect(imported.tags).toBe('imported')

    const added = getSubscription(2) as Record<string, unknown>
    expect(added.title).toBe('Brand New')
    expect(countRows('subscriptions')).toBe(2)
  })

  it('imports attachments for accounts added during a merge', () => {
    seedLocalSubscription()
    const payload: BackupPayload = {
      ...mergePayload(),
      attachments: [
        {
          id: 1,
          subscription_id: 1,
          file_name: 'first.pdf',
          mime_type: 'application/pdf',
          size_bytes: 4,
          data_base64: 'JVBERi0=',
          created_at: NOW
        },
        {
          id: 2,
          subscription_id: 2,
          file_name: 'second.pdf',
          mime_type: 'application/pdf',
          size_bytes: 4,
          data_base64: 'JVBERi0=',
          created_at: NOW
        }
      ]
    }

    applyBackupImport(db, payload, {
      strategy: 'merge',
      onDuplicateId: 'keep_local',
      onSimilarSubscription: 'keep_both'
    })

    const imported = db
      .prepare('SELECT subscription_id FROM attachments WHERE file_name = ?')
      .get('second.pdf') as { subscription_id: number }
    expect(countRows('subscriptions')).toBe(2)
    expect(imported.subscription_id).toBe(2)
  })
})

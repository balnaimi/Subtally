// @vitest-environment jsdom
/**
 * UI scenario tests for the settings family of screens.
 *
 * Each test drives the real React components with `@testing-library/user-event`
 * and asserts both the user-visible outcome and the resulting SQLite state.
 * The bridge is the real `window.api` contract backed by the app's real schema
 * (see `tests/harness`).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { CategoriesPage } from '../src/renderer/src/pages/CategoriesPage'
import { TagsPage } from '../src/renderer/src/pages/TagsPage'
import { PaymentMethodsPanel } from '../src/renderer/src/components/PaymentMethodsPanel'
import { SettingsPage } from '../src/renderer/src/pages/SettingsPage'
import { MONTHLY_BUDGET_LIMIT_KEY, PIN_ENABLED_KEY } from '../src/renderer/src/lib/settingsKeys'
import { APP_LANGUAGE_KEY } from '../src/renderer/src/lib/appLocale'
import { localIsoDateInDays } from '../src/shared/date'

/** Real English strings from the shipped bundle. */
const EN = {
  save: text('common.save'),
  delete: text('common.delete'),
  edit: text('common.edit'),
  cancel: text('common.cancel'),
  confirmDeleteCategory: text('categories.confirmDelete'),
  addCategory: text('categories.add'),
  confirmDeleteTag: text('tags.confirmDelete'),
  addTag: text('tags.add'),
  activeTagCountOne: text('tags.activeCount_one'),
  walletTab: text('payment.walletTab'),
  cardTab: text('payment.cardTab'),
  addWallet: text('payment.addWallet'),
  saveWallet: text('payment.saveWallet'),
  noWallets: text('payment.noWallets'),
  addCard: text('payment.addCard'),
  saveCard: text('payment.saveCard'),
  cardDescriptionPlaceholder: text('payment.cardDescriptionPlaceholder'),
  confirmDeleteCard: text('payment.confirmDeleteCard'),
  confirmDeleteWallet: text('payment.confirmDeleteWallet'),
  editWalletTitle: text('payment.editWalletTitle'),
  editCardTitle: text('payment.editCardTitle'),
  budgetTitle: text('settings.budgetTitle'),
  budgetLabel: text('settings.budgetLabel'),
  tabDanger: text('settings.tabDanger'),
  dangerZoneTitle: text('settings.dangerZoneTitle'),
  dangerResetShowCode: text('settings.dangerResetShowCode'),
  dangerResetExecute: text('settings.dangerResetExecute'),
  dangerResetFailed: text('settings.dangerResetFailed'),
  dangerResetCodeMismatch: text('settings.dangerResetCodeMismatch'),
  languageArabic: text('settings.languageArabic'),
  languageEnglish: text('settings.languageEnglish'),
  pinBadgeOn: text('settings.pinBadgeOn'),
  pinBadgeOff: text('settings.pinBadgeOff'),
  pinBtnChange: text('settings.pinBtnChange'),
  pinLockPause: text('settings.pinLockPause'),
  pinBtnContinue: text('settings.pinBtnContinue'),
  pinBtnCancel: text('settings.pinBtnCancel'),
  pinChangeStepCurrent: text('settings.pinChangeStepCurrent'),
  pinChangeStepNew: text('settings.pinChangeStepNew'),
  pinRemoveStored: text('settings.pinRemoveStored'),
  pinRemoveBoxTitle: text('settings.pinRemoveBoxTitle'),
  pinRemoveStepCurrent: text('settings.pinRemoveStepCurrent'),
  pinWrongCurrent: text('settings.pinWrongCurrent'),
  pinRemoveConfirm: text('settings.pinRemoveConfirm'),
  pinRemovedOk: text('settings.pinRemovedOk'),
  genericError: text('errors.generic'),
  backupTitle: text('backup.title'),
  backupExport: text('backup.exportButton'),
  backupExportEncrypted: text('backup.exportEncryptedButton'),
  backupRestore: text('backup.restoreButton'),
  backupPassphraseLabel: text('backup.passphraseLabel'),
  backupPassphraseNeeded: text('backup.passphraseNeededTitle'),
  backupPassphraseWrong: text('backup.passphraseWrong'),
  backupPassphraseUnlock: text('backup.passphraseUnlock'),
  snapshotsTitle: text('settings.snapshotsTitle'),
  snapshotsKindMigration: text('settings.snapshotsKindMigration'),
  snapshotsRestore: text('settings.snapshotsRestore'),
  snapshotsSchema17: text('settings.snapshotsSchema').replace('{{v}}', '17'),
  tabExport: text('settings.tabExport'),
  remindersEnable: text('settings.remindersEnable'),
  snoozeTitle: text('settings.reminderSnoozeTitle'),
  snooze1d: text('settings.reminderSnooze1d'),
  snooze7d: text('settings.reminderSnooze7d'),
  snoozeResume: text('settings.reminderSnoozeResume'),
  snoozeActive: text('settings.reminderSnoozeActive'),
  snoozedUntil: text('settings.reminderSnoozedUntil').replace('{{date}}', '')
}

/** Smallest payload the import dialog accepts. */
function previewFixture(): unknown {
  return {
    filePath: '/tmp/secret.json',
    exportVersion: 9,
    exportScope: 'full',
    exportedAt: '2026-01-01T00:00:00.000Z',
    backupAppVersion: '4.47.0-test',
    deviceLabel: null,
    counts: {
      db: { subscriptions: 0, payment_events: 0, categories: 0, credit_cards: 0, wallet_methods: 0 },
      file: { subscriptions: 1, payment_events: 0, categories: 0, credit_cards: 0, wallet_methods: 0 }
    },
    idConflicts: {
      subscriptions: 0,
      categories: 0,
      credit_cards: 0,
      wallet_methods: 0,
      payment_events: 0
    },
    similarSubscriptions: [],
    similarTruncated: false
  }
}

let db: TestDb

// --- helpers ---------------------------------------------------------------

function tableCount(table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as { c: number }).c
}

function readSetting(key: string): string | null {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    { value: string } | undefined
  return row?.value ?? null
}

function writeSetting(key: string, value: string): void {
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(key, value)
}

function seedSubscription(
  opts: {
    title?: string
    categoryId?: number | null
    tags?: string | null
    creditCardId?: number | null
    walletMethodId?: number | null
  } = {}
): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (title, billing_model, amount_original, currency_code, next_due_date, start_date,
          category_id, tags, credit_card_id, wallet_method_id, created_at, updated_at)
       VALUES (?, 'recurring', 10, 'USD', '2026-06-01', '2026-01-01', ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .run(
      opts.title ?? 'Seeded account',
      opts.categoryId ?? null,
      opts.tags ?? null,
      opts.creditCardId ?? null,
      opts.walletMethodId ?? null
    )
  return Number(info.lastInsertRowid)
}

/** The form that contains a given heading, e.g. `text('payment.addCard')`. */
function formFor(heading: string): HTMLFormElement {
  const form = screen.getByText(heading).closest('form')
  if (!form) throw new Error(`No form found for heading "${heading}"`)
  return form
}

function settingSection(heading: string): HTMLElement {
  const section = screen.getByText(heading).closest('section')
  if (!section) throw new Error(`No section found for heading "${heading}"`)
  return section
}

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  localStorage.clear()
  document.documentElement.lang = ''
  document.documentElement.dir = ''
  await setLanguage('en')
})

afterEach(() => {
  cleanup()
  db.close()
})

// --- 1. categories ---------------------------------------------------------

describe('Categories page', () => {
  it('adds, renames and deletes a category, clearing subscription links', async () => {
    const subId = seedSubscription({ title: 'Netflix' })
    const user = userEvent.setup()

    renderWithProviders(<CategoriesPage />)
    const addForm = formFor(EN.addCategory)

    await user.type(within(addForm).getByRole('textbox'), 'Streaming')
    await user.click(within(addForm).getByRole('button', { name: EN.addCategory }))
    await screen.findByDisplayValue('Streaming')

    const category = db
      .prepare('SELECT id, name, sort_order FROM categories WHERE name = ?')
      .get('Streaming') as { id: number; name: string; sort_order: number }
    expect(category.sort_order).toBe(0)
    expect(tableCount('categories')).toBe(1)

    // Rename through the row's Save button.
    const nameInput = screen.getByDisplayValue('Streaming')
    await user.clear(nameInput)
    await user.type(nameInput, 'Media')
    await user.click(screen.getByRole('button', { name: EN.save }))
    await waitFor(() => {
      const row = db.prepare('SELECT name FROM categories WHERE id = ?').get(category.id) as {
        name: string
      }
      expect(row.name).toBe('Media')
    })

    // Link a subscription, then delete the category.
    db.prepare('UPDATE subscriptions SET category_id = ? WHERE id = ?').run(category.id, subId)

    await user.click(screen.getByRole('button', { name: EN.delete }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(EN.confirmDeleteCategory)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: EN.delete }))

    await waitFor(() => {
      expect(tableCount('categories')).toBe(0)
      const sub = db.prepare('SELECT category_id FROM subscriptions WHERE id = ?').get(subId) as {
        category_id: number | null
      }
      expect(sub.category_id).toBeNull()
    })
    expect(screen.queryByDisplayValue('Media')).toBeNull()
  })
})

// --- 2. tags ---------------------------------------------------------------

describe('Tags page', () => {
  it('keeps the tag vocabulary and subscription tags in sync', async () => {
    const subId = seedSubscription({ title: 'Spotify', tags: 'work,family' })
    const user = userEvent.setup()

    renderWithProviders(<TagsPage />)
    const addForm = formFor(EN.addTag)

    await user.type(within(addForm).getByRole('textbox'), 'family')
    await user.click(within(addForm).getByRole('button', { name: EN.addTag }))
    await screen.findByDisplayValue('family')

    const tag = db.prepare('SELECT id, name FROM tags WHERE name = ?').get('family') as {
      id: number
      name: string
    }
    expect(tableCount('tags')).toBe(1)
    // Active-usage count is rendered from the subscription's comma-separated column.
    const expectedCount = EN.activeTagCountOne.replace('{{count}}', '1')
    expect(screen.getAllByText(expectedCount).length).toBeGreaterThan(0)

    // Rename: the vocabulary row and every subscription tag string follow.
    const nameInput = screen.getByDisplayValue('family')
    await user.clear(nameInput)
    await user.type(nameInput, 'household')
    await user.click(screen.getByRole('button', { name: EN.save }))
    await waitFor(() => {
      const row = db.prepare('SELECT name FROM tags WHERE id = ?').get(tag.id) as { name: string }
      expect(row.name).toBe('household')
      const sub = db.prepare('SELECT tags FROM subscriptions WHERE id = ?').get(subId) as {
        tags: string
      }
      expect(sub.tags).toBe('work,household')
    })

    // Delete: vocabulary row gone, tag stripped from the subscription.
    await user.click(screen.getByRole('button', { name: EN.delete }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(EN.confirmDeleteTag)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: EN.delete }))

    await waitFor(() => {
      expect(tableCount('tags')).toBe(0)
      const sub = db.prepare('SELECT tags FROM subscriptions WHERE id = ?').get(subId) as {
        tags: string | null
      }
      expect(sub.tags).toBe('work')
    })
  })
})

// --- 3. payment methods ----------------------------------------------------

describe('Payment methods panel', () => {
  it('adds, edits and deletes cards and wallets, clearing the links they own', async () => {
    const user = userEvent.setup()
    renderWithProviders(<PaymentMethodsPanel />)

    // Wallet tab is the default; wait for the first load to settle.
    await screen.findByText(EN.noWallets)

    // --- add a card ---
    await user.click(screen.getByRole('button', { name: EN.cardTab }))
    const cardForm = formFor(EN.addCard)
    await user.type(
      within(cardForm).getByPlaceholderText(EN.cardDescriptionPlaceholder),
      'Main card'
    )
    const cardInputs = within(cardForm).getAllByRole('textbox')
    await user.type(cardInputs[1], '4242')
    const [, yearInput] = within(cardForm).getAllByRole('spinbutton')
    await user.clear(yearInput)
    await user.type(yearInput, '2030')
    await user.click(within(cardForm).getByRole('button', { name: EN.saveCard }))

    await waitFor(() => expect(tableCount('credit_cards')).toBe(1))
    const card = db.prepare('SELECT * FROM credit_cards').get() as {
      id: number
      brand: string
      last4: string
      exp_year: number
      description: string | null
    }
    expect(card.brand).toBe('VISA')
    expect(card.last4).toBe('4242')
    expect(card.exp_year).toBe(2030)
    expect(card.description).toBe('Main card')

    // --- add a wallet linked to that card ---
    await user.click(screen.getByRole('button', { name: EN.walletTab }))
    const walletForm = formFor(EN.addWallet)
    const [serviceSelect, linkSelect] = within(walletForm).getAllByRole('combobox')
    await user.selectOptions(serviceSelect, 'STRIPE')
    await user.type(within(walletForm).getByRole('textbox'), 'me@example.com')
    await user.selectOptions(linkSelect, String(card.id))
    await user.click(within(walletForm).getByRole('button', { name: EN.saveWallet }))

    await waitFor(() => expect(tableCount('wallet_methods')).toBe(1))
    const wallet = db.prepare('SELECT * FROM wallet_methods').get() as {
      id: number
      service_code: string
      account_text: string
      linked_card_id: number | null
    }
    expect(wallet.service_code).toBe('STRIPE')
    expect(wallet.account_text).toBe('me@example.com')
    expect(wallet.linked_card_id).toBe(card.id)

    // An account references both methods.
    const subId = seedSubscription({
      title: 'Paid account',
      creditCardId: card.id,
      walletMethodId: wallet.id
    })

    // --- edit the wallet ---
    await user.click(screen.getByRole('button', { name: EN.edit }))
    const walletEdit = screen.getByText(EN.editWalletTitle).closest('li') as HTMLElement
    const accountInput = within(walletEdit).getByRole('textbox')
    await user.clear(accountInput)
    await user.type(accountInput, 'billing@example.com')
    await user.click(within(walletEdit).getByRole('button', { name: EN.save }))
    await waitFor(() => {
      const row = db
        .prepare('SELECT account_text FROM wallet_methods WHERE id = ?')
        .get(wallet.id) as {
        account_text: string
      }
      expect(row.account_text).toBe('billing@example.com')
    })

    // --- edit the card ---
    await user.click(screen.getByRole('button', { name: EN.cardTab }))
    await user.click(screen.getByRole('button', { name: EN.edit }))
    const cardEdit = screen.getByText(EN.editCardTitle).closest('li') as HTMLElement
    const description = within(cardEdit).getByPlaceholderText(EN.cardDescriptionPlaceholder)
    await user.clear(description)
    await user.type(description, 'Travel card')
    const cardEditInputs = within(cardEdit).getAllByRole('textbox')
    await user.clear(cardEditInputs[1])
    await user.type(cardEditInputs[1], '1111')
    await user.click(within(cardEdit).getByRole('button', { name: EN.save }))
    await waitFor(() => {
      const row = db
        .prepare('SELECT last4, description FROM credit_cards WHERE id = ?')
        .get(card.id) as { last4: string; description: string | null }
      expect(row.last4).toBe('1111')
      expect(row.description).toBe('Travel card')
    })

    // --- delete the card while a wallet still links to it ---
    await user.click(screen.getByRole('button', { name: EN.delete }))
    let dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(EN.confirmDeleteCard)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: EN.delete }))

    await waitFor(() => {
      expect(tableCount('credit_cards')).toBe(0)
      const sub = db
        .prepare('SELECT credit_card_id FROM subscriptions WHERE id = ?')
        .get(subId) as { credit_card_id: number | null }
      expect(sub.credit_card_id).toBeNull()
      const walletRow = db
        .prepare('SELECT linked_card_id FROM wallet_methods WHERE id = ?')
        .get(wallet.id) as { linked_card_id: number | null }
      expect(walletRow.linked_card_id).toBeNull()
    })

    // --- delete the wallet ---
    await user.click(screen.getByRole('button', { name: EN.walletTab }))
    await user.click(screen.getByRole('button', { name: EN.delete }))
    dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(EN.confirmDeleteWallet)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: EN.delete }))

    await waitFor(() => {
      expect(tableCount('wallet_methods')).toBe(0)
      const sub = db
        .prepare('SELECT wallet_method_id FROM subscriptions WHERE id = ?')
        .get(subId) as { wallet_method_id: number | null }
      expect(sub.wallet_method_id).toBeNull()
    })
  })
})

// --- 4. settings -----------------------------------------------------------

describe('Settings page', () => {
  it('saves and clears the monthly budget setting', async () => {
    writeSetting(MONTHLY_BUDGET_LIMIT_KEY, '500')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    const section = settingSection(EN.budgetTitle)
    const input = within(section).getByLabelText(EN.budgetLabel) as HTMLInputElement
    await waitFor(() => expect(input.value).toBe('500'))

    await user.clear(input)
    await user.type(input, '1500')
    await user.click(within(section).getByRole('button', { name: EN.save }))
    await waitFor(() => expect(readSetting(MONTHLY_BUDGET_LIMIT_KEY)).toBe('1500'))

    // Emptying the field disables the budget again.
    await user.clear(input)
    await user.click(within(section).getByRole('button', { name: EN.save }))
    await waitFor(() => expect(readSetting(MONTHLY_BUDGET_LIMIT_KEY)).toBe(''))
  })

  it('switches the UI language and persists language plus direction', async () => {
    writeSetting(APP_LANGUAGE_KEY, 'en')
    writeSetting(MONTHLY_BUDGET_LIMIT_KEY, '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    // Budget renders after the language/theme load has resolved.
    await screen.findByDisplayValue('1')

    await user.click(screen.getByRole('button', { name: EN.languageArabic }))
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('ar')
      expect(document.documentElement.dir).toBe('rtl')
      expect(readSetting(APP_LANGUAGE_KEY)).toBe('ar')
    })

    await user.click(screen.getByRole('button', { name: EN.languageEnglish }))
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en')
      expect(document.documentElement.dir).toBe('ltr')
      expect(readSetting(APP_LANGUAGE_KEY)).toBe('en')
    })
  })

  it('rejects a mismatched danger-zone confirmation code', async () => {
    writeSetting(MONTHLY_BUDGET_LIMIT_KEY, '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    await screen.findByDisplayValue('1')

    await user.click(screen.getByRole('button', { name: EN.tabDanger }))
    await user.click(await screen.findByRole('button', { name: EN.dangerResetShowCode }))
    const section = settingSection(EN.dangerZoneTitle)
    await user.type(within(section).getByRole('textbox'), '000000')
    await user.click(within(section).getByRole('button', { name: EN.dangerResetExecute }))

    await screen.findByText(EN.dangerResetCodeMismatch)
  })

  it('surfaces a failed danger-zone reset to the user', async () => {
    installApi(db, {
      resetLocalDatabase: async () => ({ ok: false as const, error: 'boom' })
    })
    writeSetting(MONTHLY_BUDGET_LIMIT_KEY, '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    await screen.findByDisplayValue('1')

    await user.click(screen.getByRole('button', { name: EN.tabDanger }))
    await user.click(await screen.findByRole('button', { name: EN.dangerResetShowCode }))

    const code = (await screen.findByText(/^\d{6}$/)).textContent as string
    const section = settingSection(EN.dangerZoneTitle)
    await user.type(within(section).getByRole('textbox'), code)
    await user.click(within(section).getByRole('button', { name: EN.dangerResetExecute }))

    await screen.findByText(`${EN.dangerResetFailed} — ${EN.genericError}`)
  })
})

// --- 5. PIN / security -----------------------------------------------------

describe('Settings PIN section', () => {
  it('renders the lock controls and clears the stored PIN', async () => {
    const clearPinArgs: Array<string | undefined> = []
    const verifyPinArgs: string[] = []
    installApi(db, {
      pinStatus: async () => ({ enabled: true, hasPin: true }),
      verifyPin: async (pin: string) => {
        verifyPinArgs.push(pin)
        return true
      },
      clearPin: async (currentPin?: string) => {
        clearPinArgs.push(currentPin)
        return { ok: true as const }
      }
    })
    writeSetting(PIN_ENABLED_KEY, '1')
    writeSetting(MONTHLY_BUDGET_LIMIT_KEY, '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    await screen.findByDisplayValue('1')

    // Lock-enabled controls.
    await screen.findByText(EN.pinBadgeOn)
    expect(screen.getByRole('button', { name: EN.pinBtnChange })).toBeTruthy()
    expect(screen.getByRole('button', { name: EN.pinLockPause })).toBeTruthy()
    expect(screen.getByRole('button', { name: EN.pinRemoveStored })).toBeTruthy()
    expect(screen.getByText(EN.pinRemoveBoxTitle)).toBeTruthy()
    expect(screen.queryByText(EN.pinBadgeOff)).toBeNull()

    // The current PIN the user types is forwarded when changing the lock.
    await user.click(screen.getByRole('button', { name: EN.pinBtnChange }))
    const currentPanel = screen.getByText(EN.pinChangeStepCurrent).closest('div') as HTMLElement
    const currentInput = currentPanel.querySelector('input[type="password"]') as HTMLInputElement
    await user.type(currentInput, '4321')
    await user.click(within(currentPanel).getByRole('button', { name: EN.pinBtnContinue }))
    await waitFor(() => expect(verifyPinArgs).toEqual(['4321']))

    // Leave the change flow so the removal button is enabled again.
    const newPanel = screen.getByText(EN.pinChangeStepNew).closest('div') as HTMLElement
    await user.click(within(newPanel).getByRole('button', { name: EN.pinBtnCancel }))

    // Removal asks for the current PIN first, then confirms.
    await user.click(screen.getByRole('button', { name: EN.pinRemoveStored }))
    const removePanel = screen.getByText(EN.pinRemoveStepCurrent).closest('div') as HTMLElement
    const removeInput = removePanel.querySelector('input[type="password"]') as HTMLInputElement
    await user.type(removeInput, '4321')
    await user.click(within(removePanel).getByRole('button', { name: EN.pinBtnContinue }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(EN.pinRemoveConfirm)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: EN.pinRemoveStored }))

    // The verified PIN is what reaches the main process.
    await waitFor(() => expect(clearPinArgs.length).toBe(1))
    expect(clearPinArgs[0]).toBe('4321')
    await screen.findByText(EN.pinRemovedOk)
    await waitFor(() => expect(readSetting(PIN_ENABLED_KEY)).toBe('0'))
  })

  it('reports a refused PIN removal instead of claiming success', async () => {
    installApi(db, {
      pinStatus: async () => ({ enabled: true, hasPin: true }),
      verifyPin: async () => true,
      // The main process refuses: the current PIN it received was wrong.
      clearPin: async () => ({ ok: false, error: 'wrong_pin' })
    })
    writeSetting(PIN_ENABLED_KEY, '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    await screen.findByText(EN.pinBadgeOn)

    await user.click(screen.getByRole('button', { name: EN.pinRemoveStored }))
    const removePanel = screen.getByText(EN.pinRemoveStepCurrent).closest('div') as HTMLElement
    const removeInput = removePanel.querySelector('input[type="password"]') as HTMLInputElement
    await user.type(removeInput, '4321')
    await user.click(within(removePanel).getByRole('button', { name: EN.pinBtnContinue }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: EN.pinRemoveStored }))

    // The lock must stay enabled and the failure must be visible.
    await screen.findByText(EN.pinWrongCurrent)
    expect(readSetting(PIN_ENABLED_KEY)).toBe('1')
  })
})

// --- 6. encrypted backups and recovery copies ------------------------------

describe('Encrypted backup and recovery copies', () => {
  it('encrypts the export only when a passphrase was typed', async () => {
    const { recorded } = installApi(db)
    writeSetting(MONTHLY_BUDGET_LIMIT_KEY, '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    await user.click(screen.getByRole('button', { name: EN.tabExport }))
    const section = await screen.findByText(EN.backupTitle).then((el) => {
      const s = el.closest('section')
      if (!s) throw new Error('no backup section')
      return s
    })

    // No passphrase: the plain export button, called without one.
    await user.click(within(section).getByRole('button', { name: EN.backupExport }))
    await waitFor(() => expect(recorded.backupExportCalls).toHaveLength(1))
    expect(recorded.backupExportCalls[0]).toEqual({ passphrase: undefined })

    // Typing one switches the button and sends the secret to the main process.
    await user.type(screen.getByLabelText(EN.backupPassphraseLabel), 'correct horse')
    await user.click(within(section).getByRole('button', { name: EN.backupExportEncrypted }))
    await waitFor(() => expect(recorded.backupExportCalls).toHaveLength(2))
    expect(recorded.backupExportCalls[1]).toEqual({ passphrase: 'correct horse' })
  })

  it('asks for the passphrase of an encrypted file and reuses the chosen path', async () => {
    let attempt = 0
    const { recorded } = installApi(db, {
      backupPrepareImport: async (opts: unknown) => {
        recorded.backupPrepareCalls.push(opts)
        attempt += 1
        if (attempt === 1) {
          return { ok: false as const, error: 'passphrase-required', filePath: '/tmp/secret.json' }
        }
        if ((opts as { passphrase?: string }).passphrase !== 'open sesame') {
          return { ok: false as const, error: 'bad-passphrase', filePath: '/tmp/secret.json' }
        }
        return { ok: true as const, preview: previewFixture(), encrypted: true }
      }
    })
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    await user.click(screen.getByRole('button', { name: EN.tabExport }))
    await screen.findByText(EN.backupTitle)

    await user.click(screen.getByRole('button', { name: EN.backupRestore }))
    await screen.findByText(EN.backupPassphraseNeeded)

    // A wrong passphrase reports itself and keeps the panel open.
    const panel = screen.getByText(EN.backupPassphraseNeeded).closest('div') as HTMLElement
    const unlock = panel.querySelector('input[type="password"]') as HTMLInputElement
    await user.type(unlock, 'nope')
    await user.click(screen.getByRole('button', { name: EN.backupPassphraseUnlock }))
    await screen.findByText(EN.backupPassphraseWrong)

    await user.clear(unlock)
    await user.type(unlock, 'open sesame')
    await user.click(screen.getByRole('button', { name: EN.backupPassphraseUnlock }))

    // The retry must reuse the path the main process handed back, not re-pick it.
    await waitFor(() => expect(recorded.backupPrepareCalls).toHaveLength(3))
    expect(recorded.backupPrepareCalls[1]).toEqual({
      passphrase: 'nope',
      filePath: '/tmp/secret.json'
    })
    expect(recorded.backupPrepareCalls[2]).toEqual({
      passphrase: 'open sesame',
      filePath: '/tmp/secret.json'
    })
    await screen.findByRole('dialog')
  })

  it('lists recovery copies and puts one back after confirming', async () => {
    const { recorded } = installApi(db, {
      listSnapshots: async () => [
        {
          kind: 'migration' as const,
          fileName: 'subtally-v17-2026-01-01T00-00-00-000Z.db',
          path: '/data/pre-migration-backups/subtally-v17-2026-01-01T00-00-00-000Z.db',
          sizeBytes: 4096,
          createdAt: '2026-01-01T00:00:00.000Z',
          schemaVersion: 17
        }
      ]
    })
    writeSetting(MONTHLY_BUDGET_LIMIT_KEY, '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    await user.click(screen.getByRole('button', { name: EN.tabExport }))
    await screen.findByText(EN.snapshotsTitle)

    const row = await screen.findByTestId('snapshot-row')
    expect(within(row).getByText(`${EN.snapshotsKindMigration} — ${EN.snapshotsSchema17}`)).toBeTruthy()

    await user.click(within(row).getByRole('button', { name: EN.snapshotsRestore }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: EN.snapshotsRestore }))

    await waitFor(() => expect(recorded.restoreSnapshotCalls).toHaveLength(1))
    expect(recorded.restoreSnapshotCalls[0]).toBe(
      '/data/pre-migration-backups/subtally-v17-2026-01-01T00-00-00-000Z.db'
    )
  })
})

// --- 7. reminder snooze -----------------------------------------------------

describe('Reminder snooze', () => {
  it('pauses reminders for a week and resumes them on demand', async () => {
    installApi(db)
    writeSetting('reminders_enabled', '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    const section = (await screen.findByText(EN.snoozeTitle)).closest('section') as HTMLElement
    // Nothing scheduled yet.
    expect(within(section).getByText(EN.snoozeActive)).toBeTruthy()

    await user.click(within(section).getByRole('button', { name: EN.snooze7d }))

    // The stored day is one week out, and the panel reflects it.
    await waitFor(() => {
      const stored = readSetting('reminder_snooze_until')
      expect(stored).toBe(localIsoDateInDays(7))
    })
    await waitFor(() => {
      expect(within(section).queryByText(EN.snoozeActive)).toBeNull()
    })

    await user.click(within(section).getByRole('button', { name: EN.snoozeResume }))
    await waitFor(() => expect(readSetting('reminder_snooze_until')).toBe(''))
    await waitFor(() => expect(within(section).getByText(EN.snoozeActive)).toBeTruthy())
  })

  it('offers a single day as well as a week', async () => {
    installApi(db)
    writeSetting('reminders_enabled', '1')
    const user = userEvent.setup()

    renderWithProviders(<SettingsPage />)
    const section = (await screen.findByText(EN.snoozeTitle)).closest('section') as HTMLElement
    await user.click(within(section).getByRole('button', { name: EN.snooze1d }))

    await waitFor(() => expect(readSetting('reminder_snooze_until')).toBe(localIsoDateInDays(1)))
  })

  it('keeps the snooze controls disabled while reminders are off', async () => {
    installApi(db)
    const user = userEvent.setup()
    renderWithProviders(<SettingsPage />)

    const section = (await screen.findByText(EN.snoozeTitle)).closest('section') as HTMLElement
    // Reminders are off by default, so there is nothing to pause.
    expect(within(section).getByRole('button', { name: EN.snooze1d })).toHaveProperty(
      'disabled',
      true
    )

    await user.click(within(section).getByRole('checkbox', { name: EN.remindersEnable }))
    await waitFor(() =>
      expect(within(section).getByRole('button', { name: EN.snooze1d })).toHaveProperty(
        'disabled',
        false
      )
    )
  })
})

import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AUTO_BACKUP_DAYS_KEY,
  AUTO_BACKUP_DIR_KEY,
  AUTO_BACKUP_ENABLED_KEY,
  getPrimaryCurrencyCode,
  getSetting,
  LAST_AUTO_BACKUP_AT_KEY,
  LAST_MANUAL_BACKUP_AT_KEY,
  MONTHLY_BUDGET_LIMIT_KEY,
  PIN_ENABLED_KEY,
  setSetting
} from '../db/repo'
import { CLOSE_ACTION_KEY, DEVICE_NAME_KEY } from '../lib/settingsKeys'
import { useFxManager } from '../hooks/useFx'
import { CategoriesPage } from './CategoriesPage'
import { TagsPage } from './TagsPage'
import { ImportBackupDialog } from '../components/ImportBackupDialog'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { formatUiError } from '../lib/uiErrors'
import type { BackupImportPreview } from '../types/backupIPC'
import { type AppLocale, loadAppLocale } from '../lib/appLocale'
import { applyThemeMode, loadThemePreference, watchSystemTheme } from '../lib/theme'
import type { ThemePreference } from '../../../shared/types'
import { LanguageSection } from '../components/settings/LanguageSection'
import { AppearanceSection } from '../components/settings/AppearanceSection'
import { CloseActionSection, type CloseActionPref } from '../components/settings/CloseActionSection'
import { BudgetSection } from '../components/settings/BudgetSection'
import { ShortcutsSection } from '../components/settings/ShortcutsSection'
import { CurrencySection } from '../components/settings/CurrencySection'
import { RemindersSection } from '../components/settings/RemindersSection'
import { PinSection, type PinPanel } from '../components/settings/PinSection'
import { FxSection } from '../components/settings/FxSection'
import { UpdateSection } from '../components/settings/UpdateSection'
import { BackupSection } from '../components/settings/BackupSection'
import { ImportAccountsSection } from '../components/settings/ImportAccountsSection'
import { StatementScanSection } from '../components/settings/StatementScanSection'
import { SnapshotsSection } from '../components/settings/SnapshotsSection'
import { DiagnosticsSection } from '../components/settings/DiagnosticsSection'
import { ExportSection } from '../components/settings/ExportSection'
import { DangerSection, type DangerStep } from '../components/settings/DangerSection'

const OVERRIDES_KEY = 'fx_overrides_json'
const CACHE_KEY = 'fx_rates_cache'

type TabId = 'app' | 'categories' | 'tags' | 'export' | 'danger'

export function SettingsPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<TabId>('app')
  const [overridesText, setOverridesText] = useState('{}')
  const [fxAt, setFxAt] = useState<string | null>(null)
  const [backupMsg, setBackupMsg] = useState<string | null>(null)
  const [backupBusy, setBackupBusy] = useState(false)
  const [fxMsg, setFxMsg] = useState<string | null>(null)
  const [fxErrDetail, setFxErrDetail] = useState<string | null>(null)
  const [fxBusy, setFxBusy] = useState(false)
  const [overridesErr, setOverridesErr] = useState<string | null>(null)
  const [remindersOn, setRemindersOn] = useState(false)
  const [reminderDays, setReminderDays] = useState('7')
  const [reminderWeekly, setReminderWeekly] = useState(false)
  const [reminderMonthly, setReminderMonthly] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)
  const [primaryCurrency, setPrimaryCurrency] = useState('QAR')
  const [pinHasStored, setPinHasStored] = useState(false)
  const [pinRemoveConfirmOpen, setPinRemoveConfirmOpen] = useState(false)
  const [pinEnabled, setPinEnabled] = useState(false)
  const [pinPanel, setPinPanel] = useState<PinPanel>(null)
  const [pinCurrent, setPinCurrent] = useState('')
  const [pin1, setPin1] = useState('')
  const [pin2, setPin2] = useState('')
  const [pinBusy, setPinBusy] = useState(false)
  const [pinFeedback, setPinFeedback] = useState<string | null>(null)
  /** Holds the current PIN between the verify step and the change/remove step. */
  const pinVerifiedRef = useRef('')
  const [dangerStep, setDangerStep] = useState<DangerStep>(0)
  const [dangerCode, setDangerCode] = useState('')
  const [dangerTyped, setDangerTyped] = useState('')
  const [dangerBusy, setDangerBusy] = useState(false)
  const [dangerMsg, setDangerMsg] = useState<string | null>(null)
  const [importPreview, setImportPreview] = useState<BackupImportPreview | null>(null)
  const [importDlgOpen, setImportDlgOpen] = useState(false)
  const [importApplying, setImportApplying] = useState(false)
  /** Only held in memory: an encrypted backup needs it again when it is applied. */
  const [importPassphrase, setImportPassphrase] = useState('')
  const [appLanguage, setAppLanguage] = useState<AppLocale>('en')
  const [themeMode, setThemeMode] = useState<ThemePreference>(loadThemePreference)
  const [closeAction, setCloseAction] = useState<CloseActionPref>('ask')
  const [monthlyBudget, setMonthlyBudget] = useState('')
  const [autoBackupOn, setAutoBackupOn] = useState(false)
  const [autoBackupDays, setAutoBackupDays] = useState('30')
  const [autoBackupDir, setAutoBackupDir] = useState('')
  const [deviceName, setDeviceName] = useState('')
  const [lastAutoBackup, setLastAutoBackup] = useState<string | null>(null)
  const [lastManualBackup, setLastManualBackup] = useState<string | null>(null)
  const [updateMsg, setUpdateMsg] = useState<string | null>(null)
  const [updateBusy, setUpdateBusy] = useState(false)
  const [updateDownloadUrl, setUpdateDownloadUrl] = useState<string | null>(null)
  const { hydrate, refresh, fx } = useFxManager()

  const syncFxAt = useCallback(async () => {
    const cache = await getSetting(CACHE_KEY)
    if (!cache) {
      setFxAt(null)
      return
    }
    try {
      const p = JSON.parse(cache) as { fetchedAt?: string }
      setFxAt(p.fetchedAt ?? null)
    } catch {
      setFxAt(null)
    }
  }, [])

  const syncPinStateFromDb = useCallback(async () => {
    try {
      const [st, pe] = await Promise.all([window.api.pinStatus(), getSetting(PIN_ENABLED_KEY)])
      setPinHasStored(Boolean(st?.hasPin))
      setPinEnabled(pe === '1')
    } catch {
      setPinHasStored(false)
      setPinEnabled(false)
    }
  }, [])

  useEffect(() => {
    void (async () => {
      const raw = await getSetting(OVERRIDES_KEY)
      if (raw) setOverridesText(raw)
      await syncFxAt()
      const rem = await getSetting('reminders_enabled')
      setRemindersOn(rem === '1')
      const rd = await getSetting('reminder_due_days')
      const d = Math.max(1, Math.min(90, parseInt(rd ?? '7', 10) || 7))
      setReminderDays(String(d))
      const rw = await getSetting('reminder_weekly_enabled')
      setReminderWeekly(rw === '1')
      const rm = await getSetting('reminder_monthly_enabled')
      setReminderMonthly(rm === '1')
      const prim = await getPrimaryCurrencyCode()
      setPrimaryCurrency(prim)
      const lang = await loadAppLocale()
      setAppLanguage(lang)
      const mode = loadThemePreference()
      setThemeMode(mode)
      applyThemeMode(mode)
      const budget = await getSetting(MONTHLY_BUDGET_LIMIT_KEY)
      setMonthlyBudget(budget ?? '')
      const abOn = await getSetting(AUTO_BACKUP_ENABLED_KEY)
      setAutoBackupOn(abOn === '1')
      const abd = await getSetting(AUTO_BACKUP_DAYS_KEY)
      setAutoBackupDays(String(Math.max(1, Math.min(90, parseInt(abd ?? '7', 10) || 7))))
      const abDir = await getSetting(AUTO_BACKUP_DIR_KEY)
      setAutoBackupDir(abDir ?? '')
      setDeviceName((await getSetting(DEVICE_NAME_KEY)) ?? '')
      setLastAutoBackup(await getSetting(LAST_AUTO_BACKUP_AT_KEY))
      setLastManualBackup(await getSetting(LAST_MANUAL_BACKUP_AT_KEY))
      const ca = await getSetting(CLOSE_ACTION_KEY)
      setCloseAction(ca === 'tray' || ca === 'quit' ? ca : 'ask')
      await syncPinStateFromDb()
    })()
  }, [syncFxAt, syncPinStateFromDb])

  useEffect(() => {
    return watchSystemTheme(() => {
      if (themeMode === 'system') applyThemeMode('system')
    })
  }, [themeMode])

  useEffect(() => {
    if (tab !== 'danger') {
      setDangerStep(0)
      setDangerCode('')
      setDangerTyped('')
      setDangerMsg(null)
    }
  }, [tab])

  // The URL is the single source of truth for the active tab; the effect no
  // longer rewrites the search params it depends on.
  useEffect(() => {
    const raw = searchParams.get('tab')
    if (raw === 'payments') {
      void nav('/payments', { replace: true })
      return
    }
    if (raw === 'categories' || raw === 'tags' || raw === 'export' || raw === 'danger') {
      setTab(raw)
    } else if (raw === 'sync') {
      setTab('export')
    } else {
      setTab('app')
    }
  }, [searchParams, nav, setSearchParams])

  function selectTab(id: TabId) {
    setTab(id)
    if (id === 'app') {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ tab: id }, { replace: true })
    }
  }

  function resetPinWorkflow() {
    setPinPanel(null)
    setPinCurrent('')
    setPin1('')
    setPin2('')
    // A verified PIN is only kept for the length of one workflow.
    pinVerifiedRef.current = ''
  }

  async function removeStoredPinFully() {
    if (!pinHasStored) return
    setPinRemoveConfirmOpen(false)
    setPinBusy(true)
    try {
      // Report what actually happened instead of always claiming success: the
      // main process refuses to clear a PIN without the current one.
      const r = await window.api.clearPin(pinVerifiedRef.current)
      if (!r.ok) {
        setPinFeedback(
          r.error === 'wrong_pin' ? t('settings.pinWrongCurrent') : t('settings.pinRemoveFailed')
        )
        return
      }
      await setSetting(PIN_ENABLED_KEY, '0')
      resetPinWorkflow()
      setPinFeedback(t('settings.pinRemovedOk'))
      await syncPinStateFromDb()
    } finally {
      setPinBusy(false)
    }
  }

  useEffect(() => {
    if (tab === 'app') void syncPinStateFromDb()
  }, [tab, syncPinStateFromDb])

  async function applyImport(
    filePath: string,
    options: { strategy: 'replace' | 'merge'; onDuplicateId: 'keep_local' | 'prefer_import' }
  ) {
    setBackupMsg(null)
    setImportApplying(true)
    try {
      const r = await window.api.backupApplyImport({
        filePath,
        ...options,
        passphrase: importPassphrase || undefined
      })
      if (r.ok) {
        setImportDlgOpen(false)
        setImportPreview(null)
        setImportPassphrase('')
        setBackupMsg(t('backup.importOk'))
        window.setTimeout(() => {
          window.location.reload()
        }, 600)
      } else {
        setBackupMsg(`${t('backup.error')} — ${formatUiError(t, r.error)}`)
      }
    } finally {
      setImportApplying(false)
    }
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: 'app', label: t('settings.tabApp') },
    { id: 'categories', label: t('settings.tabCategories') },
    { id: 'tags', label: t('settings.tabTags') },
    { id: 'export', label: t('settings.tabExport') },
    { id: 'danger', label: t('settings.tabDanger') }
  ]

  return (
    <div className="stack mx-auto max-w-2xl">
      <ConfirmDialog
        open={pinRemoveConfirmOpen}
        title={t('confirmDialog.pinRemoveTitle')}
        message={t('settings.pinRemoveConfirm')}
        variant="danger"
        confirmLabel={t('settings.pinRemoveStored')}
        onConfirm={removeStoredPinFully}
        onCancel={() => setPinRemoveConfirmOpen(false)}
      />
      <h1 className="page-title">{t('settings.title')}</h1>

      <div className="row row-wrap gap-s6">
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            className={`chip ${tab === x.id ? 'chip-active' : 'chip-idle'}`}
            onClick={() => selectTab(x.id)}
          >
            {x.label}
          </button>
        ))}
      </div>

      {tab === 'app' ? (
        <div className="stack-s16">
          <LanguageSection appLanguage={appLanguage} setAppLanguage={setAppLanguage} />

          <AppearanceSection themeMode={themeMode} setThemeMode={setThemeMode} />

          <CloseActionSection closeAction={closeAction} setCloseAction={setCloseAction} />

          <BudgetSection monthlyBudget={monthlyBudget} setMonthlyBudget={setMonthlyBudget} />

          <ShortcutsSection />

          <CurrencySection
            primaryCurrency={primaryCurrency}
            setPrimaryCurrency={setPrimaryCurrency}
          />

          <RemindersSection
            remindersOn={remindersOn}
            setRemindersOn={setRemindersOn}
            reminderDays={reminderDays}
            setReminderDays={setReminderDays}
            reminderWeekly={reminderWeekly}
            setReminderWeekly={setReminderWeekly}
            reminderMonthly={reminderMonthly}
            setReminderMonthly={setReminderMonthly}
          />

          <PinSection
            pinEnabled={pinEnabled}
            setPinEnabled={setPinEnabled}
            pinHasStored={pinHasStored}
            pinFeedback={pinFeedback}
            setPinFeedback={setPinFeedback}
            pinBusy={pinBusy}
            setPinBusy={setPinBusy}
            pinPanel={pinPanel}
            setPinPanel={setPinPanel}
            pinCurrent={pinCurrent}
            setPinCurrent={setPinCurrent}
            pin1={pin1}
            setPin1={setPin1}
            pin2={pin2}
            setPin2={setPin2}
            pinVerifiedRef={pinVerifiedRef}
            setPinRemoveConfirmOpen={setPinRemoveConfirmOpen}
            resetPinWorkflow={resetPinWorkflow}
            syncPinStateFromDb={syncPinStateFromDb}
          />

          <FxSection
            overridesText={overridesText}
            setOverridesText={setOverridesText}
            overridesErr={overridesErr}
            setOverridesErr={setOverridesErr}
            fxAt={fxAt}
            fxMsg={fxMsg}
            setFxMsg={setFxMsg}
            fxErrDetail={fxErrDetail}
            setFxErrDetail={setFxErrDetail}
            fxBusy={fxBusy}
            setFxBusy={setFxBusy}
            syncFxAt={syncFxAt}
            hydrate={hydrate}
            refresh={refresh}
            fx={fx}
          />

          <UpdateSection
            updateMsg={updateMsg}
            setUpdateMsg={setUpdateMsg}
            updateBusy={updateBusy}
            setUpdateBusy={setUpdateBusy}
            updateDownloadUrl={updateDownloadUrl}
            setUpdateDownloadUrl={setUpdateDownloadUrl}
          />

          <DiagnosticsSection />
        </div>
      ) : null}

      {tab === 'categories' ? <CategoriesPage omitTitle /> : null}
      {tab === 'tags' ? <TagsPage omitTitle /> : null}
      {tab === 'export' ? (
        <div className="stack-s24">
          <ImportAccountsSection />
          <StatementScanSection />

          <BackupSection
            backupMsg={backupMsg}
            setBackupMsg={setBackupMsg}
            backupBusy={backupBusy}
            setBackupBusy={setBackupBusy}
            lastManualBackup={lastManualBackup}
            setLastManualBackup={setLastManualBackup}
            autoBackupOn={autoBackupOn}
            setAutoBackupOn={setAutoBackupOn}
            autoBackupDays={autoBackupDays}
            setAutoBackupDays={setAutoBackupDays}
            autoBackupDir={autoBackupDir}
            setAutoBackupDir={setAutoBackupDir}
            deviceName={deviceName}
            setDeviceName={setDeviceName}
            lastAutoBackup={lastAutoBackup}
            setLastAutoBackup={setLastAutoBackup}
            setImportPreview={setImportPreview}
            setImportDlgOpen={setImportDlgOpen}
            setImportPassphrase={setImportPassphrase}
          />

          <ExportSection exportBusy={exportBusy} setExportBusy={setExportBusy} />

          <SnapshotsSection />
        </div>
      ) : null}

      {tab === 'danger' ? (
        <div className="stack-s24">
          <DangerSection
            dangerStep={dangerStep}
            setDangerStep={setDangerStep}
            dangerCode={dangerCode}
            setDangerCode={setDangerCode}
            dangerTyped={dangerTyped}
            setDangerTyped={setDangerTyped}
            dangerBusy={dangerBusy}
            setDangerBusy={setDangerBusy}
            dangerMsg={dangerMsg}
            setDangerMsg={setDangerMsg}
          />
        </div>
      ) : null}

      <ImportBackupDialog
        open={importDlgOpen}
        preview={importPreview}
        applying={importApplying}
        onClose={() => {
          if (importApplying) return
          setImportDlgOpen(false)
          setImportPreview(null)
        }}
        onConfirm={(filePath, options) => void applyImport(filePath, options)}
      />
    </div>
  )
}

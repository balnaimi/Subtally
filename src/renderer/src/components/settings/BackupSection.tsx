import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AUTO_BACKUP_DAYS_KEY,
  AUTO_BACKUP_ENABLED_KEY,
  getSetting,
  LAST_AUTO_BACKUP_AT_KEY,
  LAST_MANUAL_BACKUP_AT_KEY,
  setSetting
} from '../../db/repo'
import { AUTO_BACKUP_ENCRYPT_KEY, DEVICE_NAME_KEY } from '../../lib/settingsKeys'
import { formatUiError } from '../../lib/uiErrors'
import type { BackupImportPreview } from '../../types/backupIPC'

export type BackupSectionProps = {
  backupMsg: string | null
  setBackupMsg: (value: string | null) => void
  backupBusy: boolean
  setBackupBusy: (busy: boolean) => void
  lastManualBackup: string | null
  setLastManualBackup: (value: string | null) => void
  autoBackupOn: boolean
  setAutoBackupOn: (on: boolean) => void
  autoBackupDays: string
  setAutoBackupDays: (days: string) => void
  autoBackupDir: string
  setAutoBackupDir: (dir: string) => void
  deviceName: string
  setDeviceName: (name: string) => void
  lastAutoBackup: string | null
  setLastAutoBackup: (value: string | null) => void
  setImportPreview: (preview: BackupImportPreview) => void
  setImportDlgOpen: (open: boolean) => void
  /** Kept for the apply step so an encrypted file is not asked for twice. */
  setImportPassphrase: (passphrase: string) => void
}

export function BackupSection({
  backupMsg,
  setBackupMsg,
  backupBusy,
  setBackupBusy,
  lastManualBackup,
  setLastManualBackup,
  autoBackupOn,
  setAutoBackupOn,
  autoBackupDays,
  setAutoBackupDays,
  autoBackupDir,
  setAutoBackupDir,
  deviceName,
  setDeviceName,
  lastAutoBackup,
  setLastAutoBackup,
  setImportPreview,
  setImportDlgOpen,
  setImportPassphrase
}: BackupSectionProps) {
  const { t } = useTranslation()
  const [exportPassphrase, setExportPassphrase] = useState('')
  const [encryptAuto, setEncryptAuto] = useState(false)
  const [hasPin, setHasPin] = useState(false)
  const [unlockPassphrase, setUnlockPassphrase] = useState('')
  // Set when the chosen file needs a passphrase; holds the path so the retry does
  // not re-open the file picker.
  const [needsPassphrase, setNeedsPassphrase] = useState<{
    filePath: string
    wrong: boolean
  } | null>(null)

  useEffect(() => {
    void getSetting(AUTO_BACKUP_ENCRYPT_KEY).then((v) => setEncryptAuto(v === '1'))
    void window.api.pinStatus().then((s) => setHasPin(s.enabled && s.hasPin))
  }, [])

  async function setAutoBackupEncryption(on: boolean) {
    // Without a PIN there is no key, so the switch stays off and says why.
    if (on && !hasPin) return
    setEncryptAuto(on)
    await setSetting(AUTO_BACKUP_ENCRYPT_KEY, on ? '1' : '0')
  }

  async function handleBackupExport() {
    setBackupMsg(null)
    setBackupBusy(true)
    try {
      const passphrase = exportPassphrase.length > 0 ? exportPassphrase : undefined
      const r = await window.api.backupExport({ passphrase })
      if (r.ok) {
        setBackupMsg(`${t('backup.exportOk')}: ${r.path}`)
        const now = new Date().toISOString()
        await setSetting(LAST_MANUAL_BACKUP_AT_KEY, now)
        setLastManualBackup(now)
      } else if (r.canceled) {
        setBackupMsg(t('backup.canceled'))
      } else {
        setBackupMsg(`${t('backup.error')} — ${formatUiError(t, r.error)}`)
      }
    } finally {
      setBackupBusy(false)
    }
  }

  async function prepareImport(passphrase?: string, filePath?: string) {
    setBackupMsg(null)
    setBackupBusy(true)
    try {
      const r = await window.api.backupPrepareImport({ passphrase, filePath })
      if (r.ok) {
        setNeedsPassphrase(null)
        setUnlockPassphrase('')
        setImportPassphrase(passphrase ?? '')
        setImportPreview(r.preview)
        setImportDlgOpen(true)
      } else if (r.canceled) {
        setBackupMsg(t('backup.canceled'))
      } else if (r.error === 'passphrase-required' || r.error === 'bad-passphrase') {
        setNeedsPassphrase({ filePath: r.filePath ?? '', wrong: r.error === 'bad-passphrase' })
      } else {
        setBackupMsg(`${t('backup.error')} — ${formatUiError(t, r.error)}`)
      }
    } finally {
      setBackupBusy(false)
    }
  }

  async function setAutoBackupEnabled(on: boolean) {
    setAutoBackupOn(on)
    await setSetting(AUTO_BACKUP_ENABLED_KEY, on ? '1' : '0')
  }

  async function saveAutoBackupDays() {
    const d = Math.max(1, Math.min(365, parseInt(autoBackupDays, 10) || 30))
    setAutoBackupDays(String(d))
    await setSetting(AUTO_BACKUP_DAYS_KEY, String(d))
  }

  async function saveDeviceName() {
    await setSetting(DEVICE_NAME_KEY, deviceName.trim())
  }

  async function pickAutoBackupDir() {
    const r = await window.api.chooseAutoBackupDir()
    if (r.ok) setAutoBackupDir(r.path)
  }

  async function runAutoBackupNow() {
    setBackupMsg(null)
    setBackupBusy(true)
    try {
      const r = await window.api.autoBackupRun()
      if (r.ok) {
        setBackupMsg(`${t('settings.autoBackupOk')}: ${r.path}`)
        setLastAutoBackup(new Date().toISOString())
        await setSetting(LAST_AUTO_BACKUP_AT_KEY, new Date().toISOString())
      } else {
        setBackupMsg(`${t('backup.error')} — ${formatUiError(t, r.error)}`)
      }
    } finally {
      setBackupBusy(false)
    }
  }

  return (
    <>
      <section className="card stack-s16">
        <h3 className="fs-16 fw-600">{t('backup.title')}</h3>
        <p className="fs-14 leading-relaxed muted">{t('backup.hint')}</p>
        <div>
          <label className="label" htmlFor="field-backup-passphrase">
            {t('backup.passphraseLabel')}
          </label>
          <input
            id="field-backup-passphrase"
            type="password"
            autoComplete="new-password"
            className="input mt-s4 max-w-md"
            value={exportPassphrase}
            onChange={(e) => setExportPassphrase(e.target.value)}
          />
          <p className="mt-s4 fs-12 muted">{t('backup.passphraseHint')}</p>
        </div>
        <div className="row gap-s12 ">
          <button
            type="button"
            className="btn btn-primary min-h-s48 grow fs-16"
            disabled={backupBusy}
            onClick={() => void handleBackupExport()}
          >
            {exportPassphrase.length > 0
              ? t('backup.exportEncryptedButton')
              : t('backup.exportButton')}
          </button>
          <button
            type="button"
            className="btn btn-secondary min-h-s48 grow fs-16"
            disabled={backupBusy}
            onClick={() => void prepareImport()}
          >
            {t('backup.restoreButton')}
          </button>
        </div>
        {needsPassphrase ? (
          <div className="stack-s8 bordered r-md p-s12">
            <p className="fs-14 fw-600">{t('backup.passphraseNeededTitle')}</p>
            <p className={needsPassphrase.wrong ? 'fs-12 tone-danger' : 'fs-12 muted'}>
              {needsPassphrase.wrong
                ? t('backup.passphraseWrong')
                : t('backup.passphraseNeededHint')}
            </p>
            <label className="label" htmlFor="field-unlock-passphrase">
              {t('backup.passphraseLabel')}
            </label>
            <input
              id="field-unlock-passphrase"
              type="password"
              autoComplete="off"
              className="input"
              value={unlockPassphrase}
              onChange={(e) => setUnlockPassphrase(e.target.value)}
            />
            <div className="row gap-s8">
              <button
                type="button"
                className="btn btn-primary"
                disabled={backupBusy || unlockPassphrase.length === 0}
                onClick={() =>
                  void prepareImport(unlockPassphrase, needsPassphrase.filePath || undefined)
                }
              >
                {t('backup.passphraseUnlock')}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setNeedsPassphrase(null)
                  setUnlockPassphrase('')
                }}
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        ) : null}
        {backupMsg ? <p className="callout-muted">{backupMsg}</p> : null}
        {lastManualBackup ? (
          <p className="fs-12 muted">
            {t('settings.lastManualBackup')}: {lastManualBackup.slice(0, 19)}
          </p>
        ) : (
          <p className="fs-12 tone-danger">{t('settings.backupReminder')}</p>
        )}
        <p className="fs-12 muted">{t('backup.versionHint', { exportV: 6 })}</p>
      </section>

      <section className="card stack-s16">
        <h3 className="fs-16 fw-600">{t('settings.autoBackupTitle')}</h3>
        <p className="fs-14 leading-relaxed muted">{t('settings.autoBackupHint')}</p>
        <div>
          <label className="label" htmlFor="field-devicename">
            {t('settings.deviceName')}
          </label>
          <input
            id="field-devicename"
            type="text"
            className="input mt-s4 max-w-md"
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            onBlur={() => void saveDeviceName()}
            placeholder={t('settings.deviceNamePlaceholder')}
          />
          <p className="mt-s4 fs-12 muted">{t('settings.deviceNameHint')}</p>
        </div>
        <label className="row cursor-pointer gap-s10 fs-14">
          <input
            type="checkbox"
            className="sq-s16 r-xs bordered tone-success"
            checked={autoBackupOn}
            onChange={(e) => void setAutoBackupEnabled(e.target.checked)}
          />
          {t('settings.autoBackupEnable')}
        </label>
        <div className="row gap-s12 row-end">
          <div>
            <label className="label" htmlFor="field-autobackupdays">
              {t('settings.autoBackupDays')}
            </label>
            <input
              id="field-autobackupdays"
              type="number"
              min={1}
              max={365}
              className="input mt-s4 max-w-s128"
              value={autoBackupDays}
              onChange={(e) => setAutoBackupDays(e.target.value)}
              onBlur={() => void saveAutoBackupDays()}
            />
            <p className="mt-s4 fs-12 muted">{t('settings.autoBackupDaysHint')}</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void pickAutoBackupDir()}
          >
            {t('settings.autoBackupChooseDir')}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={backupBusy || !autoBackupDir}
            onClick={() => void runAutoBackupNow()}
          >
            {t('settings.autoBackupRunNow')}
          </button>
        </div>
        {autoBackupDir ? (
          <p className="break-all fs-12 muted" dir="ltr">
            {autoBackupDir}
          </p>
        ) : null}
        <div className="bordered r-md p-s12 stack-s8">
          <label className="row cursor-pointer gap-s10 fs-14">
            <input
              type="checkbox"
              className="sq-s16 r-xs bordered tone-success"
              checked={encryptAuto}
              disabled={!hasPin}
              onChange={(e) => void setAutoBackupEncryption(e.target.checked)}
            />
            {t('settings.autoBackupEncrypt')}
          </label>
          <p className={hasPin ? 'fs-12 muted' : 'fs-12 tone-danger'}>
            {hasPin ? t('settings.autoBackupEncryptHint') : t('settings.autoBackupEncryptNeedsPin')}
          </p>
        </div>
        {lastAutoBackup ? (
          <p className="fs-12 muted">
            {t('settings.lastAutoBackup')}: {lastAutoBackup.slice(0, 19)}
          </p>
        ) : null}
      </section>
    </>
  )
}

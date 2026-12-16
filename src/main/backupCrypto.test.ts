import { describe, expect, it, vi } from 'vitest'
import {
  BackupCryptoError,
  decryptBackupPayload,
  encryptBackupPayload,
  isEncryptedBackup
} from './backupCrypto'
import {
  buildBackupPayloadFromDatabase,
  parseBackupJson,
  parseBackupText,
  serializeBackupPayload
} from './backup'
import { createTestDb } from '../../tests/harness/db'

vi.mock('electron', () => ({
  app: { getVersion: () => '4.47.0-test' },
  dialog: {},
  ipcMain: { handle: vi.fn() }
}))

const SECRET = 'correct horse battery staple'

function sampleBackupJson(): string {
  const db = createTestDb()
  try {
    db.prepare(
      `INSERT INTO subscriptions (title, notes, billing_model, amount_original, currency_code, created_at, updated_at)
       VALUES ('Netflix', 'shared with family', 'recurring', 42.5, 'USD', datetime('now'), datetime('now'))`
    ).run()
    return JSON.stringify(buildBackupPayloadFromDatabase(db, 'full'), null, 2)
  } finally {
    db.close()
  }
}

describe('encrypted backup envelope', () => {
  it('round-trips the backup JSON with the right passphrase', () => {
    const plain = sampleBackupJson()
    const envelope = encryptBackupPayload(plain, SECRET)
    expect(isEncryptedBackup(envelope)).toBe(true)
    expect(decryptBackupPayload(envelope, SECRET)).toBe(plain)
  })

  it('opens encrypted backups written before the Subtally rename', () => {
    const plain = sampleBackupJson()
    const envelope = JSON.parse(encryptBackupPayload(plain, SECRET)) as Record<string, unknown>
    envelope.format = 'ishtarkati-encrypted-backup'
    const legacy = JSON.stringify(envelope)
    expect(isEncryptedBackup(legacy)).toBe(true)
    expect(decryptBackupPayload(legacy, SECRET)).toBe(plain)
  })

  it('never leaves the account data readable in the file', () => {
    const envelope = encryptBackupPayload(sampleBackupJson(), SECRET)
    expect(envelope).not.toContain('Netflix')
    expect(envelope).not.toContain('shared with family')
    expect(envelope).not.toContain('42.5')
  })

  it('rejects a wrong passphrase', () => {
    const envelope = encryptBackupPayload(sampleBackupJson(), SECRET)
    expect(() => decryptBackupPayload(envelope, 'not the passphrase')).toThrow(BackupCryptoError)
    try {
      decryptBackupPayload(envelope, 'not the passphrase')
    } catch (e) {
      expect((e as BackupCryptoError).code).toBe('bad-passphrase')
    }
  })

  it('rejects a file whose ciphertext was edited', () => {
    const envelope = JSON.parse(encryptBackupPayload(sampleBackupJson(), SECRET)) as Record<
      string,
      unknown
    >
    const payload = Buffer.from(String(envelope.payload), 'base64')
    payload[0] = payload[0] ^ 0xff
    envelope.payload = payload.toString('base64')
    expect(() => decryptBackupPayload(JSON.stringify(envelope), SECRET)).toThrow(BackupCryptoError)
  })

  it('rejects a file whose KDF parameters were weakened', () => {
    // The header is authenticated as associated data, so lowering the scrypt cost
    // (or swapping the IV) breaks the tag instead of silently succeeding.
    const envelope = JSON.parse(encryptBackupPayload(sampleBackupJson(), SECRET)) as {
      kdf: { N: number }
    } & Record<string, unknown>
    envelope.kdf.N = 2
    expect(() => decryptBackupPayload(JSON.stringify(envelope), SECRET)).toThrow(BackupCryptoError)
  })

  it('accepts a passphrase typed in either Unicode normal form', () => {
    const plain = sampleBackupJson()
    // `é` has a single-codepoint and a combining form; a keyboard can produce either.
    const composed = 'café-über'
    const decomposed = composed.normalize('NFD')
    expect(composed).not.toBe(decomposed)
    expect(decryptBackupPayload(encryptBackupPayload(plain, composed), decomposed)).toBe(plain)
  })

  it('refuses an envelope version it does not understand', () => {
    const raw = JSON.stringify({
      format: 'subtally-encrypted-backup',
      version: 99,
      kdf: { name: 'scrypt', salt: 'AAAA', N: 16384, r: 8, p: 1, keyLen: 32 },
      cipher: { name: 'aes-256-gcm', iv: 'AAAA' },
      authTag: 'AAAA',
      payload: 'AAAA'
    })
    expect(() => decryptBackupPayload(raw, SECRET)).toThrow(BackupCryptoError)
  })

  it('does not mistake an ordinary backup for an encrypted one', () => {
    expect(isEncryptedBackup(sampleBackupJson())).toBe(false)
    expect(isEncryptedBackup('{ not json')).toBe(false)
    expect(isEncryptedBackup('[]')).toBe(false)
  })
})

describe('backup text handling', () => {
  it('still reads a plain backup written by an older version', () => {
    const plain = sampleBackupJson()
    const { payload, encrypted } = parseBackupText(plain)
    expect(encrypted).toBe(false)
    expect(payload.subscriptions).toHaveLength(1)
  })

  it('asks for a passphrase instead of failing when the file is encrypted', () => {
    const envelope = encryptBackupPayload(sampleBackupJson(), SECRET)
    expect(() => parseBackupText(envelope)).toThrow('passphrase-required')
    expect(() => parseBackupText(envelope, '')).toThrow('passphrase-required')
  })

  it('opens an encrypted backup once the passphrase is supplied', () => {
    const { payload, encrypted } = parseBackupText(
      encryptBackupPayload(sampleBackupJson(), SECRET),
      SECRET
    )
    expect(encrypted).toBe(true)
    expect(payload.subscriptions).toHaveLength(1)
    expect((payload.subscriptions[0] as { title: string }).title).toBe('Netflix')
  })

  it('writes plain JSON when no passphrase is given', () => {
    const db = createTestDb()
    try {
      const payload = buildBackupPayloadFromDatabase(db, 'full')
      expect(isEncryptedBackup(serializeBackupPayload(payload))).toBe(false)
      expect(parseBackupJson(serializeBackupPayload(payload)).exportVersion).toBe(
        payload.exportVersion
      )
      expect(isEncryptedBackup(serializeBackupPayload(payload, SECRET))).toBe(true)
    } finally {
      db.close()
    }
  })
})

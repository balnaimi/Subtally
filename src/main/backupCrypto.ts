/**
 * Optional encryption for backup files.
 *
 * A plain backup is readable JSON: anyone who opens the file — or finds it in a
 * synced folder — sees every account, login and amount. Passing a passphrase
 * wraps the same JSON in an AES-256-GCM envelope whose key comes from scrypt.
 *
 * The passphrase is never stored anywhere: not in the file, not in settings, not
 * on disk. Losing it means losing the file.
 *
 * Format (JSON, so a user can still tell what the file is):
 *   { format, version, kdf: { name, salt, N, r, p, keyLen },
 *     cipher: { name, iv }, authTag, payload }
 * `payload` is the base64 ciphertext of the original backup JSON.
 */

import crypto from 'node:crypto'

export const ENCRYPTED_BACKUP_FORMAT = 'subtally-encrypted-backup'
/** Envelope tag used by pre-5.0 releases; those files still restore. */
const LEGACY_ENCRYPTED_BACKUP_FORMAT = 'ishtarkati-encrypted-backup'
export const ENCRYPTED_BACKUP_VERSION = 1

/** scrypt cost parameters. Recorded in the file so older files keep opening. */
const KDF_NAME = 'scrypt'
const KDF_N = 16_384
const KDF_R = 8
const KDF_P = 1
const KEY_LEN = 32
const SALT_BYTES = 16
const IV_BYTES = 12

export type BackupCryptoErrorCode = 'bad-passphrase' | 'malformed-encrypted-backup' | 'unsupported-encrypted-backup'

export class BackupCryptoError extends Error {
  readonly code: BackupCryptoErrorCode

  constructor(code: BackupCryptoErrorCode, message: string) {
    super(message)
    this.name = 'BackupCryptoError'
    this.code = code
  }
}

interface EncryptedBackupEnvelope {
  format: string
  version: number
  kdf: { name: string; salt: string; N: number; r: number; p: number; keyLen: number }
  cipher: { name: string; iv: string }
  authTag: string
  payload: string
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

/** A format tag written by either the current app or a pre-rename backup. */
function isKnownEnvelopeFormat(format: unknown): boolean {
  return format === ENCRYPTED_BACKUP_FORMAT || format === LEGACY_ENCRYPTED_BACKUP_FORMAT
}

function toBase64(buf: Buffer): string {
  return buf.toString('base64')
}

function fromBase64(value: unknown, label: string): Buffer {
  if (typeof value !== 'string' || value.length === 0) {
    throw new BackupCryptoError('malformed-encrypted-backup', `Invalid ${label}`)
  }
  const buf = Buffer.from(value, 'base64')
  if (buf.length === 0) {
    throw new BackupCryptoError('malformed-encrypted-backup', `Invalid ${label}`)
  }
  return buf
}

function positiveInt(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : fallback
}

/**
 * Everything except the ciphertext is authenticated as associated data, so the
 * KDF parameters and the IV cannot be rewritten to weaken the file.
 */
function associatedData(parts: {
  salt: string
  iv: string
  N: number
  r: number
  p: number
  keyLen: number
}): Buffer {
  return Buffer.from(
    [
      ENCRYPTED_BACKUP_FORMAT,
      String(ENCRYPTED_BACKUP_VERSION),
      KDF_NAME,
      String(parts.N),
      String(parts.r),
      String(parts.p),
      String(parts.keyLen),
      parts.salt,
      parts.iv,
      'aes-256-gcm'
    ].join('|'),
    'utf8'
  )
}

function deriveKey(passphrase: string, salt: Buffer, N: number, r: number, p: number, keyLen: number): Buffer {
  // NFC keeps a passphrase typed on one keyboard equal to the same one composed
  // on another; `maxmem` has to allow 128 * N * r bytes or scrypt refuses to run.
  const normalized = passphrase.normalize('NFC')
  return crypto.scryptSync(normalized, salt, keyLen, {
    N,
    r,
    p,
    maxmem: Math.max(64 * 1024 * 1024, 256 * N * r)
  })
}

/** Wraps the backup JSON in an encrypted envelope, returned as JSON text. */
export function encryptBackupPayload(plaintext: string, passphrase: string): string {
  const salt = crypto.randomBytes(SALT_BYTES)
  const iv = crypto.randomBytes(IV_BYTES)
  const saltB64 = toBase64(salt)
  const ivB64 = toBase64(iv)
  const key = deriveKey(passphrase, salt, KDF_N, KDF_R, KDF_P, KEY_LEN)

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(
    associatedData({ salt: saltB64, iv: ivB64, N: KDF_N, r: KDF_R, p: KDF_P, keyLen: KEY_LEN })
  )
  const payload = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])

  const envelope: EncryptedBackupEnvelope = {
    format: ENCRYPTED_BACKUP_FORMAT,
    version: ENCRYPTED_BACKUP_VERSION,
    kdf: { name: KDF_NAME, salt: saltB64, N: KDF_N, r: KDF_R, p: KDF_P, keyLen: KEY_LEN },
    cipher: { name: 'aes-256-gcm', iv: ivB64 },
    authTag: toBase64(cipher.getAuthTag()),
    payload: toBase64(payload)
  }
  return JSON.stringify(envelope, null, 2)
}

/**
 * True when the text is an encrypted backup envelope rather than a plain backup.
 * Parses only enough to tell the two apart, so a corrupt plain JSON file still
 * reaches the normal validator and reports its own error.
 */
export function isEncryptedBackup(raw: string): boolean {
  const trimmed = raw.trimStart()
  if (!trimmed.startsWith('{')) return false
  try {
    const parsed = JSON.parse(raw) as unknown
    return isRecord(parsed) && isKnownEnvelopeFormat(parsed.format)
  } catch {
    return false
  }
}

/** Recovers the plain backup JSON from an encrypted envelope. */
export function decryptBackupPayload(raw: string, passphrase: string): string {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw) as unknown
  } catch {
    throw new BackupCryptoError('malformed-encrypted-backup', 'Invalid encrypted backup JSON')
  }
  if (!isRecord(parsed) || !isKnownEnvelopeFormat(parsed.format)) {
    throw new BackupCryptoError(
      'malformed-encrypted-backup',
      'Not an encrypted Subtally backup'
    )
  }
  if (positiveInt(parsed.version, 0) > ENCRYPTED_BACKUP_VERSION) {
    throw new BackupCryptoError(
      'unsupported-encrypted-backup',
      `Unsupported encrypted backup version: ${String(parsed.version)}`
    )
  }
  const kdf = isRecord(parsed.kdf) ? parsed.kdf : {}
  const cipherMeta = isRecord(parsed.cipher) ? parsed.cipher : {}
  if (kdf.name !== KDF_NAME || cipherMeta.name !== 'aes-256-gcm') {
    throw new BackupCryptoError('unsupported-encrypted-backup', 'Unsupported backup encryption')
  }

  const salt = fromBase64(kdf.salt, 'salt')
  const iv = fromBase64(cipherMeta.iv, 'IV')
  const authTag = fromBase64(parsed.authTag, 'authentication tag')
  const payload = fromBase64(parsed.payload, 'payload')
  const N = positiveInt(kdf.N, KDF_N)
  const r = positiveInt(kdf.r, KDF_R)
  const p = positiveInt(kdf.p, KDF_P)
  const keyLen = positiveInt(kdf.keyLen, KEY_LEN)
  // A hostile file could ask for absurd scrypt work; keep it in a sane band.
  if (N > 1_048_576 || r > 32 || p > 16 || keyLen < 16 || keyLen > 64) {
    throw new BackupCryptoError('malformed-encrypted-backup', 'Unreasonable KDF parameters')
  }

  const key = deriveKey(passphrase, salt, N, r, p, keyLen)
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAAD(
    associatedData({
      salt: toBase64(salt),
      iv: toBase64(iv),
      N,
      r,
      p,
      keyLen
    })
  )
  decipher.setAuthTag(authTag)
  try {
    return Buffer.concat([decipher.update(payload), decipher.final()]).toString('utf8')
  } catch {
    // GCM cannot tell a wrong key from a tampered file; both mean "cannot open".
    throw new BackupCryptoError('bad-passphrase', 'Wrong passphrase or damaged file')
  }
}

import { app, ipcMain, shell } from 'electron'
import fs from 'node:fs/promises'
import path from 'node:path'
import { ATTACHMENT_MAX_BYTES, attachmentMimeForFile } from '../shared/attachments'

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/

function attachmentCacheRoot(): string {
  return path.join(app.getPath('temp'), 'subtally-attachments')
}

function safeFileName(fileName: string): string {
  const base = path.basename(fileName.trim())
  const cleaned = base
    .replace(/[^\p{L}\p{N}._ -]+/gu, '_')
    .replace(/^\.+/, '')
    .slice(0, 120)
  return cleaned || 'attachment'
}

/**
 * Opens a stored receipt with the system viewer. The file is written to a
 * temporary folder first, so the app never exposes a user-chosen path to the
 * renderer or opens a file the user did not attach.
 */
export function registerAttachmentIpc(): void {
  void fs.rm(attachmentCacheRoot(), { recursive: true, force: true }).catch(() => {})
  ipcMain.handle('attachment:open', async (_event, raw?: unknown) => {
    if (!raw || typeof raw !== 'object') return { ok: false as const, error: 'attachment-invalid' }
    const payload = raw as { id?: unknown; fileName?: unknown; dataBase64?: unknown }
    const id = payload.id
    const fileName = payload.fileName
    const dataBase64 = payload.dataBase64
    if (
      typeof id !== 'number' ||
      !Number.isInteger(id) ||
      id < 1 ||
      typeof fileName !== 'string' ||
      typeof dataBase64 !== 'string' ||
      dataBase64.length === 0 ||
      !BASE64.test(dataBase64) ||
      !attachmentMimeForFile(fileName)
    ) {
      return { ok: false as const, error: 'attachment-invalid' }
    }
    const bytes = Buffer.from(dataBase64, 'base64')
    if (bytes.byteLength > ATTACHMENT_MAX_BYTES) {
      return { ok: false as const, error: 'attachment-too-large' }
    }
    const dir = path.join(attachmentCacheRoot(), String(id))
    const target = path.join(dir, safeFileName(fileName))
    try {
      await fs.rm(dir, { recursive: true, force: true })
      await fs.mkdir(dir, { recursive: true })
      await fs.writeFile(target, bytes)
      const error = await shell.openPath(target)
      return error ? { ok: false as const, error } : { ok: true as const }
    } catch (error) {
      return {
        ok: false as const,
        error: error instanceof Error ? error.message : String(error)
      }
    }
  })
}

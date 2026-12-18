// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import {
  deleteAttachment,
  insertAttachment,
  loadAttachmentData,
  loadAttachments
} from '../src/renderer/src/db/repo'
import { AttachmentsPanel } from '../src/renderer/src/components/detail/AttachmentsPanel'
import { deleteAccountUndoably, mergeAccountsUndoably } from '../src/renderer/src/lib/undoActions'
import { dismissUndo, runUndo } from '../src/renderer/src/lib/undo'
import { listTrashEntries, restoreTrashEntry } from '../src/renderer/src/lib/trash'

let db: TestDb

function seedAccount(title: string): number {
  const info = db
    .prepare(
      `INSERT INTO subscriptions
         (title, billing_model, amount_original, currency_code, created_at, updated_at)
       VALUES (?, 'recurring', 10, 'QAR', datetime('now'), datetime('now'))`
    )
    .run(title)
  return Number(info.lastInsertRowid)
}

function countRows(table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n
}

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
})

afterEach(() => {
  cleanup()
  dismissUndo()
  db.close()
})

describe('attachments storage', () => {
  it('keeps only metadata in lists and returns the payload on demand', async () => {
    const subId = seedAccount('Netflix')
    await insertAttachment(subId, {
      fileName: 'receipt.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4,
      dataBase64: 'JVBERi0='
    })

    const rows = await loadAttachments(subId)

    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ file_name: 'receipt.pdf', mime_type: 'application/pdf' })
    expect('data_base64' in rows[0]!).toBe(false)
    expect(await loadAttachmentData(rows[0]!.id)).toMatchObject({ data_base64: 'JVBERi0=' })

    await deleteAttachment(rows[0]!.id)
    expect(await loadAttachments(subId)).toEqual([])
  })

  it('rejects oversized or unsupported attachments', async () => {
    const subId = seedAccount('Netflix')
    await expect(
      insertAttachment(subId, {
        fileName: 'huge.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 11 * 1024 * 1024,
        dataBase64: 'JVBERi0='
      })
    ).rejects.toThrow('attachment_invalid')
    await expect(
      insertAttachment(subId, {
        fileName: 'notes.txt',
        mimeType: 'text/plain',
        sizeBytes: 3,
        dataBase64: 'YWJj'
      })
    ).rejects.toThrow('attachment_invalid')
  })
})

describe('AttachmentsPanel', () => {
  it('saves a PDF and opens it through the bridge', async () => {
    const subId = seedAccount('Netflix')
    const openAttachment = vi.fn(async () => ({ ok: true as const }))
    installApi(db, { openAttachment })
    const { container } = renderWithProviders(<AttachmentsPanel subscriptionId={subId} />)

    await screen.findByText(text('attachments.empty'))
    const file = new File(['%PDF-1.4 test'], 'receipt.pdf', { type: 'application/pdf' })
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [file] }
    })

    expect(await screen.findByText('receipt.pdf')).toBeTruthy()
    expect(await screen.findByText('Added 1 attachment.')).toBeTruthy()
    expect(await loadAttachments(subId)).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: text('attachments.open') }))
    await waitFor(() => expect(openAttachment).toHaveBeenCalledTimes(1))
    const payload = (openAttachment.mock.calls[0] as unknown[])[0] as {
      fileName: string
      dataBase64: string
    }
    expect(payload.fileName).toBe('receipt.pdf')
    expect(payload.dataBase64.length).toBeGreaterThan(0)
  })

  it('refuses an unsupported file and can remove a saved receipt', async () => {
    const subId = seedAccount('Netflix')
    const { container } = renderWithProviders(<AttachmentsPanel subscriptionId={subId} />)
    await screen.findByText(text('attachments.empty'))

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(['hello'], 'notes.txt', { type: 'text/plain' })] }
    })
    expect(await screen.findByText(text('attachments.typeError'))).toBeTruthy()
    expect(await loadAttachments(subId)).toEqual([])

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(['png'], 'receipt.png', { type: 'image/png' })] }
    })
    await screen.findByText('receipt.png')
    fireEvent.click(screen.getByRole('button', { name: text('attachments.remove') }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: text('attachments.removeConfirm') }))
    expect(await screen.findByText(text('attachments.empty'))).toBeTruthy()
    expect(await loadAttachments(subId)).toEqual([])
  })
})

describe('attachments and destructive account flows', () => {
  it('keeps attachments in trash and restores them with the account', async () => {
    const subId = seedAccount('Netflix')
    await insertAttachment(subId, {
      fileName: 'receipt.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4,
      dataBase64: 'JVBERi0='
    })

    await deleteAccountUndoably(subId, 'Netflix')
    expect(countRows('attachments')).toBe(0)
    dismissUndo()
    const [entry] = await listTrashEntries()
    const result = await restoreTrashEntry(entry!.id)

    expect(result.ok).toBe(true)
    expect(countRows('attachments')).toBe(1)
    expect((await loadAttachments(subId))[0]?.file_name).toBe('receipt.pdf')
  })

  it('moves attachments on merge and puts them back on undo', async () => {
    const keep = seedAccount('Netflix personal')
    const merge = seedAccount('Netflix work')
    await insertAttachment(keep, {
      fileName: 'keep.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4,
      dataBase64: 'JVBERi0='
    })
    await insertAttachment(merge, {
      fileName: 'merge.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4,
      dataBase64: 'JVBERi0='
    })

    await mergeAccountsUndoably(keep, merge, 'Netflix personal')
    expect((await loadAttachments(keep)).map((row) => row.file_name).sort()).toEqual([
      'keep.pdf',
      'merge.pdf'
    ])
    expect(await loadAttachments(merge)).toEqual([])

    await runUndo()

    expect((await loadAttachments(keep)).map((row) => row.file_name)).toEqual(['keep.pdf'])
    expect((await loadAttachments(merge)).map((row) => row.file_name)).toEqual(['merge.pdf'])
  })
})

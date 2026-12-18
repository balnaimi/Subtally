import path from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, raw?: unknown) => Promise<unknown>>(),
  openPath: vi.fn(),
  rm: vi.fn(),
  mkdir: vi.fn(),
  writeFile: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getPath: () => '/temp' },
  ipcMain: {
    handle: (channel: string, handler: (event: unknown, raw?: unknown) => Promise<unknown>) => {
      state.handlers.set(channel, handler)
    }
  },
  shell: { openPath: state.openPath }
}))

vi.mock('node:fs/promises', () => ({
  default: { rm: state.rm, mkdir: state.mkdir, writeFile: state.writeFile }
}))

import { registerAttachmentIpc } from './attachmentIpc'

function handler() {
  registerAttachmentIpc()
  return state.handlers.get('attachment:open')!
}

describe('attachment opening', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.handlers.clear()
    state.rm.mockResolvedValue(undefined)
    state.mkdir.mockResolvedValue(undefined)
    state.writeFile.mockResolvedValue(undefined)
    state.openPath.mockResolvedValue('')
  })

  it('writes the received bytes to a temporary folder and opens them', async () => {
    const result = await handler()(
      {},
      { id: 4, fileName: 'receipt.pdf', dataBase64: Buffer.from('PDF').toString('base64') }
    )

    expect(result).toEqual({ ok: true })
    expect(state.writeFile).toHaveBeenCalledWith(
      path.join('/temp', 'subtally-attachments', '4', 'receipt.pdf'),
      Buffer.from('PDF')
    )
    expect(state.openPath).toHaveBeenCalledWith(
      path.join('/temp', 'subtally-attachments', '4', 'receipt.pdf')
    )
  })

  it('rejects an unsupported file before touching the disk', async () => {
    const result = await handler()(
      {},
      { id: 4, fileName: 'program.exe', dataBase64: Buffer.from('MZ').toString('base64') }
    )

    expect(result).toEqual({ ok: false, error: 'attachment-invalid' })
    expect(state.writeFile).not.toHaveBeenCalled()
    expect(state.openPath).not.toHaveBeenCalled()
  })
})

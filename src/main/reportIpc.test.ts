import path from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, raw?: unknown) => Promise<unknown>>(),
  printToPDF: vi.fn(),
  showSaveDialog: vi.fn(),
  writeFile: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getPath: () => '/documents' },
  BrowserWindow: {
    fromWebContents: () => ({ webContents: { printToPDF: state.printToPDF } })
  },
  dialog: { showSaveDialog: state.showSaveDialog },
  ipcMain: {
    handle: (channel: string, handler: (event: unknown, raw?: unknown) => Promise<unknown>) => {
      state.handlers.set(channel, handler)
    }
  }
}))

vi.mock('node:fs/promises', () => ({
  default: { writeFile: state.writeFile }
}))

import { registerReportIpc } from './reportIpc'

function handler() {
  registerReportIpc()
  return state.handlers.get('report:savePdf')!
}

describe('report PDF save', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.handlers.clear()
  })

  it('writes the rendered web contents to the chosen PDF path', async () => {
    state.showSaveDialog.mockResolvedValue({ canceled: false, filePath: '/tmp/report.pdf' })
    state.printToPDF.mockResolvedValue(Buffer.from('pdf'))
    state.writeFile.mockResolvedValue(undefined)

    const result = await handler()({ sender: 'webContents' }, 'subtally-annual-2026.pdf')

    expect(state.showSaveDialog).toHaveBeenCalledWith(expect.anything(), {
      defaultPath: path.join('/documents', 'subtally-annual-2026.pdf'),
      filters: [{ name: 'PDF document', extensions: ['pdf'] }]
    })
    expect(state.printToPDF).toHaveBeenCalledWith({
      printBackground: true,
      pageSize: 'A4'
    })
    expect(state.writeFile).toHaveBeenCalledWith('/tmp/report.pdf', Buffer.from('pdf'))
    expect(result).toEqual({ ok: true, path: '/tmp/report.pdf' })
  })

  it('leaves everything untouched when the save dialog is canceled', async () => {
    state.showSaveDialog.mockResolvedValue({ canceled: true })

    const result = await handler()({ sender: 'webContents' }, 'subtally-annual-2026.pdf')

    expect(result).toEqual({ ok: false, canceled: true })
    expect(state.printToPDF).not.toHaveBeenCalled()
    expect(state.writeFile).not.toHaveBeenCalled()
  })
})

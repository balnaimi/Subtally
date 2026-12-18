import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import fs from 'node:fs/promises'
import path from 'node:path'

function safePdfName(raw: unknown): string {
  const requested =
    typeof raw === 'string' && raw.trim().length > 0
      ? path.basename(raw.trim())
      : 'subtally-report.pdf'
  const cleaned = requested
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
  if (!cleaned) return 'subtally-report.pdf'
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`
}

/**
 * Saves the currently rendered report area as a PDF. Print CSS in `global.css`
 * hides the app chrome and leaves only `.report-print` visible.
 */
export function registerReportIpc(): void {
  ipcMain.handle('report:savePdf', async (event, raw?: unknown) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return { ok: false as const, error: 'no-window' }
    const result = await dialog.showSaveDialog(win, {
      defaultPath: path.join(app.getPath('documents'), safePdfName(raw)),
      filters: [{ name: 'PDF document', extensions: ['pdf'] }]
    })
    if (result.canceled || !result.filePath) {
      return { ok: false as const, canceled: true }
    }
    try {
      const pdf = await win.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4'
      })
      await fs.writeFile(result.filePath, pdf)
      return { ok: true as const, path: result.filePath }
    } catch (error) {
      return {
        ok: false as const,
        error: error instanceof Error ? error.message : String(error)
      }
    }
  })
}

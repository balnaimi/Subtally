/** Small receipts and invoices: images or PDFs, stored locally with the account. */

export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024

const MIME_BY_EXTENSION: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf'
}

const ALLOWED_MIME = new Set(Object.values(MIME_BY_EXTENSION))

export function attachmentMimeForFile(fileName: string): string | null {
  const match = /(\.[A-Za-z0-9]+)$/.exec(fileName.trim())
  if (!match) return null
  return MIME_BY_EXTENSION[match[1]!.toLowerCase()] ?? null
}

export function isAllowedAttachmentMime(mimeType: string | null | undefined): boolean {
  return typeof mimeType === 'string' && ALLOWED_MIME.has(mimeType)
}

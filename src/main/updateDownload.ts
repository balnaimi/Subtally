import { app, shell } from 'electron'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { parseSha256, selectUpdateAsset } from './updateAssets'
import { fetchReleases } from './updates'
import type { UpdateDownloadFile, UpdateDownloadProgress } from '../shared/types'

export type UpdateDownloadResult =
  ({ ok: true } & UpdateDownloadFile) | { ok: false; canceled?: boolean; error: string }

interface ActiveDownload {
  version: string
  controller: AbortController
}

let activeDownload: ActiveDownload | null = null
const completedDownloads = new Map<string, UpdateDownloadFile>()

function normalizeVersion(version: string): string {
  return String(version ?? '')
    .trim()
    .replace(/^v/i, '')
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

async function exists(target: string): Promise<boolean> {
  try {
    await fs.access(target)
    return true
  } catch {
    return false
  }
}

async function downloadDirectory(): Promise<string> {
  const candidates: string[] = []
  try {
    candidates.push(app.getPath('downloads'))
  } catch {
    /* no configured downloads folder */
  }
  try {
    candidates.push(path.join(app.getPath('userData'), 'updates'))
  } catch {
    /* no userData path */
  }
  for (const candidate of candidates) {
    if (!candidate) continue
    try {
      await fs.mkdir(candidate, { recursive: true })
      return candidate
    } catch {
      /* try the next location */
    }
  }
  throw new Error('update-no-download-dir')
}

function safeFileName(name: string): string {
  const base = path.basename(name.trim())
  const cleaned = base.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '')
  return cleaned || 'Subtally-update.bin'
}

async function uniqueDestination(dir: string, fileName: string): Promise<string> {
  const ext = path.extname(fileName)
  const stem = fileName.slice(0, fileName.length - ext.length) || 'Subtally-update'
  let candidate = path.join(dir, fileName)
  let index = 1
  while ((await exists(candidate)) || (await exists(`${candidate}.part`))) {
    candidate = path.join(dir, `${stem}-${index}${ext}`)
    index += 1
  }
  return candidate
}

async function fetchChecksum(url: string, signal: AbortSignal): Promise<string | null> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Subtally' },
    signal
  })
  if (!res.ok) return null
  return res.text()
}

/**
 * Downloads the release asset for the running OS/architecture from GitHub,
 * verifies its SHA-256 sidecar, and reports progress to the caller.
 */
export async function downloadUpdate(
  rawVersion: string,
  onProgress?: (progress: UpdateDownloadProgress) => void
): Promise<UpdateDownloadResult> {
  if (activeDownload) return { ok: false, error: 'download-in-progress' }
  const version = normalizeVersion(rawVersion)
  if (!version) return { ok: false, error: 'invalid-version' }

  const cached = completedDownloads.get(version)
  if (cached && (await exists(cached.path))) {
    return { ok: true, ...cached }
  }

  const controller = new AbortController()
  activeDownload = { version, controller }
  let fileHandle: Awaited<ReturnType<typeof fs.open>> | null = null
  let partPath: string | null = null
  try {
    const releases = await fetchReleases(controller.signal)
    if (controller.signal.aborted) return { ok: false, canceled: true, error: 'canceled' }
    if (releases === null) return { ok: false, error: 'network' }
    const release = releases.find(
      (item) => !item.draft && !item.prerelease && normalizeVersion(item.tag_name ?? '') === version
    )
    if (!release) return { ok: false, error: 'release-not-found' }
    const selected = selectUpdateAsset(release.assets ?? [], process.platform, process.arch)
    if (!selected) return { ok: false, error: 'no-asset' }
    if (!selected.checksumUrl) return { ok: false, error: 'no-checksum' }

    const checksumText = await fetchChecksum(selected.checksumUrl, controller.signal)
    if (controller.signal.aborted) return { ok: false, canceled: true, error: 'canceled' }
    if (!checksumText) return { ok: false, error: 'checksum-unavailable' }
    const expected = parseSha256(checksumText)
    if (!expected) return { ok: false, error: 'checksum-invalid' }

    const response = await fetch(selected.downloadUrl, {
      headers: { 'User-Agent': 'Subtally' },
      signal: controller.signal
    })
    if (!response.ok) return { ok: false, error: 'download-failed' }
    if (!response.body) return { ok: false, error: 'download-failed' }
    const contentLength = Number(response.headers.get('content-length'))
    const totalBytes =
      selected.sizeBytes ??
      (Number.isFinite(contentLength) && contentLength > 0 ? contentLength : null)
    const fileName = safeFileName(selected.assetName)
    const finalPath = await uniqueDestination(await downloadDirectory(), fileName)
    partPath = `${finalPath}.part`
    onProgress?.({
      version,
      phase: 'downloading',
      fileName,
      receivedBytes: 0,
      totalBytes
    })
    fileHandle = await fs.open(partPath, 'w')
    const hash = crypto.createHash('sha256')
    const reader = response.body.getReader()
    let receivedBytes = 0
    let lastReport = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value || value.byteLength === 0) continue
      await fileHandle.write(value)
      hash.update(value)
      receivedBytes += value.byteLength
      const now = Date.now()
      if (now - lastReport >= 100 || (totalBytes != null && receivedBytes >= totalBytes)) {
        lastReport = now
        onProgress?.({
          version,
          phase: 'downloading',
          fileName,
          receivedBytes,
          totalBytes
        })
      }
    }
    const actual = hash.digest('hex')
    await fileHandle.close()
    fileHandle = null
    onProgress?.({
      version,
      phase: 'verifying',
      fileName,
      receivedBytes,
      totalBytes
    })
    if (actual !== expected) {
      await fs.rm(partPath, { force: true })
      partPath = null
      return { ok: false, error: 'checksum-mismatch' }
    }
    await fs.rename(partPath, finalPath)
    partPath = null
    if (process.platform === 'linux' && fileName.toLowerCase().endsWith('.appimage')) {
      await fs.chmod(finalPath, 0o755)
    }
    const stat = await fs.stat(finalPath)
    const completed: UpdateDownloadFile = {
      version,
      fileName,
      path: finalPath,
      size: stat.size
    }
    completedDownloads.set(version, completed)
    return { ok: true, ...completed }
  } catch (error) {
    if (controller.signal.aborted || isAbortError(error)) {
      return { ok: false, canceled: true, error: 'canceled' }
    }
    if (
      (error instanceof Error && error.message === 'update-no-download-dir') ||
      (typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof (error as { code?: unknown }).code === 'string')
    ) {
      return { ok: false, error: 'storage-failed' }
    }
    return {
      ok: false,
      error: 'network'
    }
  } finally {
    if (fileHandle) {
      try {
        await fileHandle.close()
      } catch {
        /* ignore close errors */
      }
    }
    if (partPath) {
      try {
        await fs.rm(partPath, { force: true })
      } catch {
        /* ignore cleanup errors */
      }
    }
    if (activeDownload?.controller === controller) activeDownload = null
  }
}

/** Aborts the active update download, if any. */
export function cancelUpdateDownload(): boolean {
  if (!activeDownload) return false
  activeDownload.controller.abort()
  return true
}

/** Opens the downloaded update file (installer, DMG or AppImage). */
export async function openDownloadedUpdate(version: string): Promise<{
  ok: boolean
  error?: string
}> {
  const file = completedDownloads.get(normalizeVersion(version))
  if (!file) return { ok: false, error: 'update-not-downloaded' }
  if (!(await exists(file.path))) {
    completedDownloads.delete(file.version)
    return { ok: false, error: 'update-missing' }
  }
  const error = await shell.openPath(file.path)
  return error ? { ok: false, error } : { ok: true }
}

/** Reveals the downloaded update in the platform file manager. */
export async function showDownloadedUpdate(version: string): Promise<{
  ok: boolean
  error?: string
}> {
  const file = completedDownloads.get(normalizeVersion(version))
  if (!file) return { ok: false, error: 'update-not-downloaded' }
  if (!(await exists(file.path))) {
    completedDownloads.delete(file.version)
    return { ok: false, error: 'update-missing' }
  }
  shell.showItemInFolder(file.path)
  return { ok: true }
}

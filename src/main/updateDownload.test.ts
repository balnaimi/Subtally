import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UpdateDownloadProgress } from '../shared/types'

const bridge = vi.hoisted(() => ({
  getPath: vi.fn(),
  getVersion: vi.fn(() => '5.0.0'),
  openPath: vi.fn(),
  showItemInFolder: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getPath: bridge.getPath, getVersion: bridge.getVersion },
  shell: { openPath: bridge.openPath, showItemInFolder: bridge.showItemInFolder }
}))

import { selectUpdateAsset } from './updateAssets'
import {
  cancelUpdateDownload,
  downloadUpdate,
  openDownloadedUpdate,
  showDownloadedUpdate
} from './updateDownload'
import { checkForUpdates } from './updates'

let tempDir = ''
const fetchMock = vi.fn<typeof fetch>()

function checksumFor(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex')
}

function makeAssets(version: string, size: number): Array<Record<string, unknown>> {
  const specs = [
    [`Subtally-${version}-linux-x86_64.AppImage`, 'https://updates.test/linux-x64.AppImage'],
    [`Subtally-${version}-linux-arm64.AppImage`, 'https://updates.test/linux-arm64.AppImage'],
    [`Subtally-${version}-mac-x64.dmg`, 'https://updates.test/mac-x64.dmg'],
    [`Subtally-${version}-mac-arm64.dmg`, 'https://updates.test/mac-arm64.dmg'],
    [`Subtally-Setup-${version}.exe`, 'https://updates.test/windows.exe']
  ]
  return specs.flatMap(([name, url]) => [
    { name, browser_download_url: url, size },
    { name: `${name}.sha256`, browser_download_url: `${url}.sha256`, size: 65 }
  ])
}

function makeRelease(version: string, body: string): Array<Record<string, unknown>> {
  return [
    {
      tag_name: `v${version}`,
      name: `Subtally ${version}`,
      draft: false,
      prerelease: false,
      html_url: `https://example.test/releases/${version}`,
      body: 'Release notes',
      assets: makeAssets(version, Buffer.byteLength(body))
    }
  ]
}

function requestUrl(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.toString()
  return input.url
}

function installFetch(version: string, body: string, checksum = checksumFor(body)): void {
  fetchMock.mockImplementation(async (input) => {
    const url = requestUrl(input)
    if (url.includes('/releases?')) {
      return new Response(JSON.stringify(makeRelease(version, body)), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
    }
    if (url.endsWith('.sha256')) {
      return new Response(`${checksum}  update\n`, { status: 200 })
    }
    return new Response(body, {
      status: 200,
      headers: { 'content-length': String(Buffer.byteLength(body)) }
    })
  })
}

beforeEach(async () => {
  vi.clearAllMocks()
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'subtally-update-'))
  bridge.getPath.mockImplementation((name: string) => {
    if (name === 'downloads') return tempDir
    if (name === 'userData') return path.join(tempDir, 'user-data')
    return tempDir
  })
  bridge.getVersion.mockReturnValue('5.0.0')
  bridge.openPath.mockResolvedValue('')
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await fs.rm(tempDir, { recursive: true, force: true })
})

describe('update download', () => {
  it('reports the matching asset and checksum availability during the update check', async () => {
    const body = 'available update'
    installFetch('5.1.0', body)

    const info = await checkForUpdates()
    const selected = selectUpdateAsset(
      makeAssets('5.1.0', Buffer.byteLength(body)),
      process.platform,
      process.arch
    )

    expect(info.hasUpdate).toBe(true)
    expect(info.latestVersion).toBe('5.1.0')
    expect(info.canDownload).toBe(true)
    expect(info.assetName).toBe(selected?.assetName)
    expect(info.url).toBe(selected?.downloadUrl)
  })

  it('downloads, verifies, and exposes the update file', async () => {
    const version = '9.9.9'
    const body = 'update-bytes'.repeat(1024)
    installFetch(version, body)
    const progress: UpdateDownloadProgress[] = []

    const result = await downloadUpdate(version, (event) => progress.push(event))

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('download failed')
    expect(await fs.readFile(result.path, 'utf8')).toBe(body)
    expect(result.fileName).toContain(version)
    expect(progress[0]).toMatchObject({
      version,
      phase: 'downloading',
      receivedBytes: 0
    })
    expect(progress.at(-1)).toMatchObject({
      version,
      phase: 'verifying',
      totalBytes: Buffer.byteLength(body)
    })

    await expect(openDownloadedUpdate(version)).resolves.toEqual({ ok: true })
    expect(bridge.openPath).toHaveBeenCalledWith(result.path)
    await expect(showDownloadedUpdate(version)).resolves.toEqual({ ok: true })
    expect(bridge.showItemInFolder).toHaveBeenCalledWith(result.path)
  })

  it('deletes the partial file when the checksum does not match', async () => {
    const version = '9.9.10'
    const body = 'tampered update'
    installFetch(version, body, checksumFor('different content'))

    const result = await downloadUpdate(version)

    expect(result).toEqual({ ok: false, error: 'checksum-mismatch' })
    expect(await fs.readdir(tempDir)).toEqual([])
  })

  it('cancels while release metadata is still loading', async () => {
    fetchMock.mockImplementation(
      async (input, init) =>
        await new Promise<Response>((_resolve, reject) => {
          if (!requestUrl(input).includes('/releases?')) {
            reject(new Error('unexpected fetch'))
            return
          }
          init?.signal?.addEventListener(
            'abort',
            () => {
              const error = new Error('aborted')
              error.name = 'AbortError'
              reject(error)
            },
            { once: true }
          )
        })
    )

    const pending = downloadUpdate('9.9.11')
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(cancelUpdateDownload()).toBe(true)

    await expect(pending).resolves.toEqual({
      ok: false,
      canceled: true,
      error: 'canceled'
    })
  })

  it('cancels an active asset download and removes the partial file', async () => {
    const version = '9.9.12'
    fetchMock.mockImplementation(async (input, init) => {
      const url = requestUrl(input)
      if (url.includes('/releases?')) {
        return new Response(JSON.stringify(makeRelease(version, 'x')), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        })
      }
      if (url.endsWith('.sha256')) {
        return new Response(`${checksumFor('x')}  update\n`, { status: 200 })
      }
      return new Response(
        new ReadableStream({
          start(controller) {
            init?.signal?.addEventListener(
              'abort',
              () => {
                const error = new Error('aborted')
                error.name = 'AbortError'
                controller.error(error)
              },
              { once: true }
            )
          }
        }),
        { status: 200, headers: { 'content-length': '1' } }
      )
    })

    const pending = downloadUpdate(version, (event) => {
      if (event.phase === 'downloading' && event.receivedBytes === 0) {
        expect(cancelUpdateDownload()).toBe(true)
      }
    })

    await expect(pending).resolves.toEqual({
      ok: false,
      canceled: true,
      error: 'canceled'
    })
    expect(await fs.readdir(tempDir)).toEqual([])
  })
})

// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { createTestDb, installApi, renderWithProviders, setLanguage, type TestDb } from './harness'
import type { UpdateInfo } from '../src/shared/types'
import { UpdateDialog } from '../src/renderer/src/components/UpdateDialog'
import UpdateNotice from '../src/renderer/src/components/UpdateNotice'
import { UpdateSection } from '../src/renderer/src/components/settings/UpdateSection'
import { resetUpdateDownload } from '../src/renderer/src/lib/updateDownload'

let db: TestDb

function availableInfo(): UpdateInfo {
  return {
    currentVersion: '5.0.0-test',
    latestVersion: '9.9.9',
    hasUpdate: true,
    name: 'Subtally 9.9.9',
    url: 'https://downloads.test/Subtally-9.9.9.AppImage',
    sourceUrl: 'https://github.com/balnaimi/Subtally/releases/tag/v9.9.9',
    notes: 'Release notes',
    canDownload: true
  }
}

function UpdateSettingsHarness() {
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState<UpdateInfo | null>(null)
  return (
    <UpdateSection
      updateMsg={msg}
      setUpdateMsg={setMsg}
      updateBusy={busy}
      setUpdateBusy={setBusy}
      updateInfo={info}
      setUpdateInfo={setInfo}
    />
  )
}

beforeEach(async () => {
  resetUpdateDownload()
  db = createTestDb()
  await setLanguage('en')
})

afterEach(async () => {
  cleanup()
  resetUpdateDownload()
  await setLanguage('en')
  db.close()
})

describe('in-app update downloads', () => {
  it('shows progress and opens the downloaded file from the update dialog', async () => {
    let resolveDownload: (result: {
      ok: true
      version: string
      fileName: string
      path: string
      size: number
    }) => void
    const downloadPromise = new Promise<{
      ok: true
      version: string
      fileName: string
      path: string
      size: number
    }>((resolve) => {
      resolveDownload = resolve
    })
    const downloadUpdate = vi.fn(() => downloadPromise)
    const openDownloadedUpdate = vi.fn(async () => ({ ok: true as const }))
    const { recorded } = installApi(db, {
      downloadUpdate,
      openDownloadedUpdate
    })
    renderWithProviders(
      <UpdateDialog
        open
        state={{
          status: 'available',
          latest: '9.9.9',
          downloadUrl: 'https://downloads.test/Subtally-9.9.9.AppImage',
          releaseUrl: 'https://github.com/balnaimi/Subtally/releases/tag/v9.9.9',
          canDownload: true,
          notes: 'Release notes'
        }}
        currentVersion="5.0.0-test"
        onClose={() => {}}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Download update' }))
    expect(downloadUpdate).toHaveBeenCalledWith('9.9.9')
    expect(await screen.findByText('Preparing download…')).toBeTruthy()
    expect(recorded.updateDownloadProgressHandlers).toHaveLength(1)

    act(() => {
      recorded.updateDownloadProgressHandlers[0]({
        version: '9.9.9',
        phase: 'downloading',
        fileName: 'Subtally-9.9.9.AppImage',
        receivedBytes: 50,
        totalBytes: 100
      })
    })
    expect(await screen.findByText('Downloading update… 50%')).toBeTruthy()

    await act(async () => {
      resolveDownload({
        ok: true,
        version: '9.9.9',
        fileName: 'Subtally-9.9.9.AppImage',
        path: '/tmp/Subtally-9.9.9.AppImage',
        size: 100
      })
      await downloadPromise
    })

    expect(await screen.findByText('Update downloaded.')).toBeTruthy()
    expect(screen.getByText('/tmp/Subtally-9.9.9.AppImage')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Open update' }))
    await waitFor(() => expect(openDownloadedUpdate).toHaveBeenCalledWith('9.9.9'))
  })

  it('checks and downloads from Settings without opening a browser', async () => {
    const downloadUpdate = vi.fn(async () => ({
      ok: true as const,
      version: '9.9.9',
      fileName: 'Subtally-9.9.9.AppImage',
      path: '/tmp/Subtally-9.9.9.AppImage',
      size: 100
    }))
    const checkForUpdates = vi.fn(async () => availableInfo())
    const { recorded } = installApi(db, { checkForUpdates, downloadUpdate })
    renderWithProviders(<UpdateSettingsHarness />)

    fireEvent.click(await screen.findByRole('button', { name: 'Check for updates' }))
    const download = await screen.findByRole('button', { name: 'Download update' })
    fireEvent.click(download)

    expect(await screen.findByText('Update downloaded.')).toBeTruthy()
    expect(downloadUpdate).toHaveBeenCalledWith('9.9.9')
    expect(recorded.externalUrls).toEqual([])
  })

  it('reports a checksum failure and offers to try again', async () => {
    const downloadUpdate = vi.fn(async () => ({
      ok: false as const,
      error: 'checksum-mismatch'
    }))
    installApi(db, { downloadUpdate })
    renderWithProviders(
      <UpdateDialog
        open
        state={{
          status: 'available',
          latest: '9.9.9',
          downloadUrl: 'https://downloads.test/Subtally-9.9.9.AppImage',
          releaseUrl: 'https://github.com/balnaimi/Subtally/releases/tag/v9.9.9',
          canDownload: true,
          notes: 'Release notes'
        }}
        currentVersion="5.0.0-test"
        onClose={() => {}}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Download update' }))
    expect(
      await screen.findByText('Could not verify the downloaded update. Nothing was saved.')
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })

  it('starts an in-app download from the update banner', async () => {
    const downloadUpdate = vi.fn(async () => ({
      ok: true as const,
      version: '9.9.9',
      fileName: 'Subtally-9.9.9.AppImage',
      path: '/tmp/Subtally-9.9.9.AppImage',
      size: 100
    }))
    const { recorded } = installApi(db, { downloadUpdate })
    renderWithProviders(
      <UpdateNotice
        latest="9.9.9"
        downloadUrl="https://downloads.test/Subtally-9.9.9.AppImage"
        sourceUrl="https://github.com/balnaimi/Subtally/releases/tag/v9.9.9"
        canDownload
        onDismiss={() => {}}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Download update' }))
    expect(downloadUpdate).toHaveBeenCalledWith('9.9.9')
    expect(await screen.findByText('Update downloaded.')).toBeTruthy()
    expect(recorded.externalUrls).toEqual([])
  })
})

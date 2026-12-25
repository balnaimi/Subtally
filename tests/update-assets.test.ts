import { describe, expect, it } from 'vitest'
import { parseSha256, selectUpdateAsset } from '../src/main/updateAssets'

const assets = [
  {
    name: 'Subtally-5.6.0-linux-x86_64.AppImage',
    browser_download_url: 'https://example.test/linux-x64.AppImage',
    size: 138
  },
  {
    name: 'Subtally-5.6.0-linux-x86_64.AppImage.sha256',
    browser_download_url: 'https://example.test/linux-x64.AppImage.sha256'
  },
  {
    name: 'Subtally-5.6.0-mac-arm64.dmg',
    browser_download_url: 'https://example.test/mac-arm64.dmg',
    size: 133
  },
  {
    name: 'Subtally-5.6.0-mac-arm64.dmg.sha256',
    browser_download_url: 'https://example.test/mac-arm64.dmg.sha256'
  },
  {
    name: 'Subtally-Setup-5.6.0.exe',
    browser_download_url: 'https://example.test/windows.exe',
    size: 131
  }
]

describe('selectUpdateAsset', () => {
  it('picks the Linux x64 AppImage and its checksum sidecar', () => {
    expect(selectUpdateAsset(assets, 'linux', 'x64')).toEqual({
      assetName: 'Subtally-5.6.0-linux-x86_64.AppImage',
      downloadUrl: 'https://example.test/linux-x64.AppImage',
      sizeBytes: 138,
      checksumUrl: 'https://example.test/linux-x64.AppImage.sha256'
    })
  })

  it('picks the arm64 DMG on Apple Silicon and the Setup on Windows', () => {
    expect(selectUpdateAsset(assets, 'darwin', 'arm64')?.assetName).toBe(
      'Subtally-5.6.0-mac-arm64.dmg'
    )
    expect(selectUpdateAsset(assets, 'win32', 'x64')?.assetName).toBe('Subtally-Setup-5.6.0.exe')
  })

  it('rejects an asset for a different architecture', () => {
    expect(selectUpdateAsset(assets, 'darwin', 'x64')).toBeNull()
    expect(selectUpdateAsset(assets, 'linux', 'arm64')).toBeNull()
  })

  it('prefers a matching architecture over a generic asset and the .exe over .msi', () => {
    const mixed = [
      {
        name: 'Subtally-Setup-5.6.0.exe',
        browser_download_url: 'https://example.test/win-generic.exe'
      },
      {
        name: 'Subtally-5.6.0-win-x64.exe',
        browser_download_url: 'https://example.test/win-x64.exe'
      },
      {
        name: 'Subtally-5.6.0-win-x64.msi',
        browser_download_url: 'https://example.test/win-x64.msi'
      }
    ]
    expect(selectUpdateAsset(mixed, 'win32', 'x64')?.assetName).toBe('Subtally-5.6.0-win-x64.exe')
  })
})

describe('parseSha256', () => {
  it('reads a standard sha256sum line', () => {
    const hash = 'a'.repeat(64)
    expect(parseSha256(`${hash}  Subtally.AppImage\n`)).toBe(hash)
  })

  it('rejects missing or malformed digests', () => {
    expect(parseSha256('not a checksum')).toBeNull()
    expect(parseSha256(`${'a'.repeat(63)} file`)).toBeNull()
  })
})

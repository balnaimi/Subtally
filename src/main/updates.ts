import { app } from 'electron'
import type { UpdateInfo } from '../shared/types'
import { compareVersions, latestReleaseInfo } from './version'
import { selectUpdateAsset, type UpdateAsset } from './updateAssets'

/** GitHub API root used for release metadata. */
export const UPDATE_API = 'https://api.github.com'
/** Public repository that publishes Subtally's releases. */
export const UPDATE_REPO = 'balnaimi/Subtally'

export interface RawRelease {
  draft?: boolean
  prerelease?: boolean
  tag_name?: string
  name?: string
  html_url?: string
  body?: string
  assets?: UpdateAsset[]
}

/** Fetch the release list. Returns `null` when the server cannot be reached. */
export async function fetchReleases(signal?: AbortSignal): Promise<RawRelease[] | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  const abort = (): void => controller.abort()
  if (signal?.aborted) controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  try {
    const res = await fetch(`${UPDATE_API}/repos/${UPDATE_REPO}/releases?per_page=30`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'Subtally'
      },
      signal: controller.signal
    })
    if (!res.ok) return null
    const data: unknown = await res.json()
    return Array.isArray(data) ? (data as RawRelease[]) : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

/**
 * Check the GitHub Releases API for a newer version. Never throws: a failure
 * degrades silently into `hasUpdate: false` with an `error` marker so the UI can
 * distinguish "up to date" from "could not check".
 */
export async function checkForUpdates(): Promise<UpdateInfo> {
  const currentVersion = app.getVersion()
  const empty: UpdateInfo = {
    currentVersion,
    latestVersion: currentVersion,
    hasUpdate: false,
    name: '',
    url: '',
    sourceUrl: '',
    notes: ''
  }

  const releases = await fetchReleases()
  if (releases === null) return { ...empty, error: 'network' }

  const latest = latestReleaseInfo(releases)
  if (!latest) return empty

  const raw = releases.find((r) => (r.tag_name || '').replace(/^v/i, '') === latest.tag) ?? {}
  const selected = selectUpdateAsset(raw.assets ?? [], process.platform, process.arch)
  const externalUrl =
    selected?.downloadUrl ||
    raw.html_url ||
    raw.assets?.find((asset) => asset.browser_download_url)?.browser_download_url ||
    ''

  return {
    currentVersion,
    latestVersion: latest.tag,
    hasUpdate: compareVersions(latest.tag, currentVersion) > 0,
    name: latest.name,
    url: externalUrl,
    canDownload: Boolean(selected?.checksumUrl && selected.downloadUrl),
    assetName: selected?.assetName,
    assetSize: selected?.sizeBytes ?? undefined,
    sourceUrl: latest.sourceUrl,
    notes: (raw.body ?? '').trim()
  }
}

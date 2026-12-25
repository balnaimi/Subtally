export interface UpdateAsset {
  name?: string
  browser_download_url?: string
  size?: number
}

export interface SelectedUpdateAsset {
  assetName: string
  downloadUrl: string
  sizeBytes: number | null
  checksumUrl: string | null
}

const PLATFORM_PATTERNS: Record<string, RegExp[]> = {
  win32: [/\.exe$/i, /\.msi$/i],
  darwin: [/\.dmg$/i, /\.zip$/i],
  linux: [/\.AppImage$/i, /\.deb$/i]
}

const ARCH_PATTERNS: Array<[string, RegExp]> = [
  ['arm64', /(?:^|[._-])(?:arm64|aarch64)(?:[._-]|$)/i],
  ['x64', /(?:^|[._-])(?:x64|x86_64|amd64)(?:[._-]|$)/i],
  ['ia32', /(?:^|[._-])(?:ia32|x86|i386|i686)(?:[._-]|$)/i]
]

function normalizeArch(arch: string): string | null {
  if (arch === 'arm64') return 'arm64'
  if (arch === 'x64' || arch === 'x86_64') return 'x64'
  if (arch === 'ia32') return 'ia32'
  return null
}

function assetArch(name: string): string | null {
  for (const [arch, pattern] of ARCH_PATTERNS) {
    if (pattern.test(name)) return arch
  }
  return null
}

/**
 * Picks the release asset matching the running OS and architecture, and the
 * adjacent checksum sidecar. Architecture-specific files win over generic ones.
 */
export function selectUpdateAsset(
  assets: UpdateAsset[],
  platform: string,
  arch: string
): SelectedUpdateAsset | null {
  const patterns = PLATFORM_PATTERNS[platform]
  if (!patterns || !Array.isArray(assets)) return null
  const wantedArch = normalizeArch(arch)

  const candidates = assets
    .map((asset) => {
      const name = asset.name?.trim() ?? ''
      if (!name || !asset.browser_download_url) return null
      const patternIndex = patterns.findIndex((pattern) => pattern.test(name))
      if (patternIndex === -1) return null
      const detectedArch = assetArch(name)
      if (detectedArch && detectedArch !== wantedArch) return null
      return {
        name,
        url: asset.browser_download_url,
        sizeBytes: Number.isFinite(asset.size) ? Number(asset.size) : null,
        patternIndex,
        exactArch: detectedArch === wantedArch
      }
    })
    .filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== null)
    .sort(
      (a, b) =>
        a.patternIndex - b.patternIndex ||
        Number(b.exactArch) - Number(a.exactArch) ||
        (b.sizeBytes ?? 0) - (a.sizeBytes ?? 0)
    )

  const best = candidates[0]
  if (!best) return null
  const checksum = assets.find(
    (asset) => asset.name === `${best.name}.sha256` && asset.browser_download_url
  )
  return {
    assetName: best.name,
    downloadUrl: best.url,
    sizeBytes: best.sizeBytes,
    checksumUrl: checksum?.browser_download_url ?? null
  }
}

/** Accepts the first 64-character hex digest in a `sha256sum`-style sidecar. */
export function parseSha256(text: string): string | null {
  const match = /(?:^|\n)\s*([a-fA-F0-9]{64})(?:\s|$)/.exec(text)
  return match ? match[1].toLowerCase() : null
}

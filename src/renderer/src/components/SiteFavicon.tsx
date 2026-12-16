import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../icons'
import {
  acquireFaviconSlot,
  faviconCandidateUrls,
  hostnameFromWebsiteUrl
} from '../lib/siteFavicon'

const FAVICON_CACHE_PREFIX = 'sk_favicon_v1:'

function readCachedFaviconIndex(host: string): number | null {
  try {
    const raw = localStorage.getItem(`${FAVICON_CACHE_PREFIX}${host}`)
    if (raw == null) return null
    const n = parseInt(raw, 10)
    return Number.isFinite(n) && n >= 0 ? n : null
  } catch {
    return null
  }
}

function writeCachedFaviconIndex(host: string, index: number): void {
  try {
    localStorage.setItem(`${FAVICON_CACHE_PREFIX}${host}`, String(index))
  } catch {
    /* ignore quota */
  }
}

const framePad = {
  xs: 'h-s20 w-s20 min-h-s20 min-w-s20 p-s2',
  sm: 'h-s28 w-s28 min-h-s28 min-w-s28 p-s4',
  md: 'h-s40 w-s40 min-h-s40 min-w-s40 p-s4',
  lg: 'h-s48 w-s48 min-h-s48 min-w-s48 p-s6'
} as const

/** Fixed icon size per frame: the SVG carries its own size. */
const frameIconSize = { xs: 12, sm: 16, md: 24, lg: 28 } as const

export function SiteFavicon({
  websiteUrl,
  size = 'md',
  className = ''
}: {
  websiteUrl: string | null | undefined
  size?: keyof typeof framePad
  className?: string
}) {
  const host = useMemo(() => hostnameFromWebsiteUrl(websiteUrl ?? null), [websiteUrl])
  const candidates = useMemo(() => (host ? faviconCandidateUrls(host) : []), [host])
  const [idx, setIdx] = useState(() => (host ? (readCachedFaviconIndex(host) ?? 0) : 0))
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setIdx(host ? (readCachedFaviconIndex(host) ?? 0) : 0)
  }, [host])

  // Wait for a fetch slot before triggering the request, and release it when the
  // image settles (or when this row unmounts first).
  useEffect(() => {
    if (!host) return
    let release: (() => void) | null = null
    let cancelled = false
    void acquireFaviconSlot().then((r) => {
      if (cancelled) {
        r()
        return
      }
      release = r
      setReady(true)
    })
    return () => {
      cancelled = true
      setReady(false)
      release?.()
    }
  }, [host, idx])

  const frame =
    `inline-flex grow-0 row-center-x r-lg bordered bg-surface-2 sh-sm ${framePad[size]} ${className}`.trim()

  if (!host || candidates.length === 0) {
    return null
  }

  if (!ready || idx >= candidates.length) {
    return (
      <span className={frame} title={host}>
        <Icon name="globe" size={frameIconSize[size]} className="tone-success" />
      </span>
    )
  }

  const src = candidates[idx]!

  return (
    <span className={frame} title={host}>
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full full object-contain"
        onLoad={() => writeCachedFaviconIndex(host, idx)}
        onError={() => setIdx((i) => i + 1)}
      />
    </span>
  )
}

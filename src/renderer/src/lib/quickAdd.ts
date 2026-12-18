import {
  hostnameFromWebsiteUrl,
  normalizeWebsiteUrlForStorage,
  websiteUrlForFormInput
} from './siteFavicon'

export interface QuickAddPrefill {
  title: string
  website_url: string
}

const SECOND_LEVEL_SUFFIXES = new Set(['ac', 'co', 'com', 'edu', 'gov', 'net', 'org'])

function cleanTrailingPunctuation(value: string): string {
  return value.replace(/[),.;!?]+$/, '')
}

function extractUrl(text: string): string | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  const withScheme = trimmed.match(/https?:\/\/[^\s<>"']+/i)
  if (withScheme) return cleanTrailingPunctuation(withScheme[0])
  const www = trimmed.match(/\bwww\.[a-z0-9.-]+\.[a-z]{2,}[^\s<>"']*/i)
  if (www) return cleanTrailingPunctuation(www[0])
  if (!/\s/.test(trimmed) && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s]*)?$/i.test(trimmed)) {
    return cleanTrailingPunctuation(trimmed)
  }
  return null
}

function titleFromUrl(url: string): string {
  const host = hostnameFromWebsiteUrl(url)?.replace(/^www\./i, '') ?? ''
  if (!host) return ''
  const labels = host.split('.').filter(Boolean)
  if (labels.length === 0) return ''
  let labelIndex = Math.max(0, labels.length - 2)
  if (labels.length >= 3 && SECOND_LEVEL_SUFFIXES.has((labels[labelIndex] ?? '').toLowerCase())) {
    labelIndex = Math.max(0, labelIndex - 1)
  }
  const label = labels[labelIndex] ?? host
  return label.replace(/[-_]+/g, ' ').replace(/\b\p{L}/gu, (letter) => letter.toUpperCase())
}

/** Turns clipboard text (usually a copied link) into an account prefill. */
export function quickAddPrefillFromText(raw: string): QuickAddPrefill {
  const text = raw.trim()
  if (!text) return { title: '', website_url: '' }
  const url = extractUrl(text)
  if (!url) {
    return { title: text.replace(/\s+/g, ' ').slice(0, 120), website_url: '' }
  }
  const normalized = normalizeWebsiteUrlForStorage(url)
  if (!normalized) {
    return { title: text.replace(/\s+/g, ' ').slice(0, 120), website_url: '' }
  }
  return {
    title: titleFromUrl(normalized) || text.replace(/\s+/g, ' ').slice(0, 120),
    website_url: websiteUrlForFormInput(normalized)
  }
}

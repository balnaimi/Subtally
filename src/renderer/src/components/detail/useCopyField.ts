import { useState } from 'react'

/** Copy-to-clipboard feedback for the detail header's copy buttons. */
export function useCopyField() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  async function copyField(text: string, key: string) {
    if (!text.trim()) return
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(null), 2000)
    } catch {
      setCopiedKey('err')
      window.setTimeout(() => setCopiedKey(null), 2000)
    }
  }

  return { copiedKey, copyField }
}

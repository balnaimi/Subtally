import { useEffect, useState } from 'react'
import type { CreditCard, WalletMethod } from '../../types'
import {
  findSimilarSubscriptions,
  loadCreditCards,
  loadTags,
  loadWalletMethods
} from '../../db/repo'

/** Payment methods and tag suggestions the form offers alongside the typed values. */
export function useFormOptions() {
  const [wallets, setWallets] = useState<WalletMethod[]>([])
  const [cards, setCards] = useState<CreditCard[]>([])
  const [tagOptions, setTagOptions] = useState<{ id: number; name: string }[]>([])

  useEffect(() => {
    // A rejected load must not escape as an unhandled rejection (which also
    // leaves the pickers silently empty).
    Promise.all([loadWalletMethods(), loadCreditCards(), loadTags()])
      .then(([w, c, tags]) => {
        setWallets(w)
        setCards(c)
        setTagOptions(tags)
      })
      .catch(() => {
        /* keep the empty defaults */
      })
  }, [])

  async function refreshTags() {
    const tags = await loadTags()
    setTagOptions(tags)
  }

  return { wallets, cards, tagOptions, refreshTags }
}

/** Debounced duplicate-account probe fed by the fields the user is editing. */
export function useSimilarSubscriptions(
  title: string,
  websiteUrl: string,
  accountLabel: string,
  loginUsername: string,
  excludeId?: number
): { id: number; title: string }[] {
  const [duplicates, setDuplicates] = useState<{ id: number; title: string }[]>([])

  useEffect(() => {
    const trimmedTitle = title.trim()
    if (trimmedTitle.length < 2) {
      setDuplicates([])
      return
    }
    const tmr = window.setTimeout(() => {
      findSimilarSubscriptions(
        {
          title: trimmedTitle,
          website_url: websiteUrl.trim() || null,
          account_label: accountLabel.trim() || null,
          login_username: loginUsername.trim() || null
        },
        excludeId
      )
        .then((rows) => setDuplicates(rows.map((r) => ({ id: r.id, title: r.title }))))
        .catch(() => setDuplicates([]))
    }, 400)
    return () => window.clearTimeout(tmr)
  }, [title, websiteUrl, accountLabel, loginUsername, excludeId])

  return duplicates
}

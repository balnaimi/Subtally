/**
 * Subtally landing page.
 * English is the source language and lives in index.html. Arabic is loaded only
 * from locales/ar.json, so every translated string stays in a translation file.
 */
(() => {
  'use strict'

  const STORAGE_KEY = 'subtally-site-lang'
  const root = document.documentElement
  const toggle = document.getElementById('lang-toggle')
  const revealElements = Array.from(document.querySelectorAll('.reveal'))
  const langOptions = Array.from(document.querySelectorAll('[data-lang-option]'))

  root.classList.add('js')

  const textTargets = Array.from(document.querySelectorAll('[data-i18n]')).map((element) => ({
    element,
    key: element.dataset.i18n,
    original: element.textContent
  }))

  const attrTargets = []
  for (const element of document.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of element.dataset.i18nAttr.split(',')) {
      const [attribute, key] = pair.split(':').map((part) => part.trim())
      if (!attribute || !key) continue
      attrTargets.push({
        element,
        attribute,
        key,
        original: element.getAttribute(attribute)
      })
    }
  }

  const descriptionMeta = document.querySelector('meta[name="description"]')
  const originalTitle = document.title
  const originalDescription = descriptionMeta?.getAttribute('content') ?? ''
  const original = {
    title: originalTitle,
    description: originalDescription
  }

  let translations = null
  let currentLanguage = 'en'

  function lookup(source, key) {
    return key.split('.').reduce((value, part) => {
      if (value && typeof value === 'object' && part in value) return value[part]
      return undefined
    }, source)
  }

  function translated(key) {
    if (currentLanguage !== 'ar' || !translations) return undefined
    const value = lookup(translations, key)
    return typeof value === 'string' ? value : undefined
  }

  async function loadArabic() {
    if (translations) return
    const response = await fetch('./locales/ar.json', { cache: 'no-store' })
    if (!response.ok) throw new Error(`Arabic locale returned ${response.status}`)
    translations = await response.json()
  }

  function syncUrl(language, mode) {
    try {
      const url = new URL(window.location.href)
      if (language === 'ar') url.searchParams.set('lang', 'ar')
      else url.searchParams.delete('lang')
      if (mode === 'replace') window.history.replaceState(null, '', url)
      else window.history.pushState(null, '', url)
    } catch {
      /* history is not essential for the language switch */
    }
  }

  function remember(language) {
    try {
      window.localStorage.setItem(STORAGE_KEY, language)
    } catch {
      /* private mode can block storage; the switch still works for this page */
    }
  }

  function apply(language) {
    currentLanguage = language
    const isArabic = language === 'ar'

    for (const target of textTargets) {
      const value = translated(target.key)
      target.element.textContent = value ?? target.original
    }
    for (const target of attrTargets) {
      const value = translated(target.key)
      if (value !== undefined) target.element.setAttribute(target.attribute, value)
      else if (target.original !== null) target.element.setAttribute(target.attribute, target.original)
      else target.element.removeAttribute(target.attribute)
    }

    root.lang = language
    root.dir = isArabic ? 'rtl' : 'ltr'
    root.dataset.language = language

    document.title =
      (isArabic && translations && translations.page?.title) || original.title
    if (descriptionMeta) {
      descriptionMeta.setAttribute(
        'content',
        (isArabic && translations && translations.page?.description) || original.description
      )
    }

    for (const option of langOptions) {
      option.classList.toggle('is-active', option.dataset.langOption === language)
    }

  }

  async function setLanguage(language, options = {}) {
    if (language === 'ar') {
      try {
        await loadArabic()
      } catch (error) {
        console.warn('Subtally: could not load the Arabic translation.', error)
        language = 'en'
      }
    }
    apply(language)
    if (options.persist !== false) {
      remember(language)
      syncUrl(language, options.mode ?? 'push')
    }
  }

  let stored = null
  try {
    stored = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
  const queryLanguage = new URLSearchParams(window.location.search).get('lang')
  const initialLanguage = queryLanguage === 'ar' || (!queryLanguage && stored === 'ar') ? 'ar' : 'en'
  void setLanguage(initialLanguage, { persist: false, mode: 'initial' })

  toggle?.addEventListener('click', () => {
    const next = currentLanguage === 'ar' ? 'en' : 'ar'
    void setLanguage(next, { persist: true, mode: 'push' })
  })

  window.addEventListener('popstate', () => {
    const language = new URLSearchParams(window.location.search).get('lang') === 'ar' ? 'ar' : 'en'
    void setLanguage(language, { persist: false })
  })

  /* Reveal-on-scroll: content is already visible without JavaScript. */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!('IntersectionObserver' in window) || reduceMotion) {
    for (const element of revealElements) element.classList.add('is-visible')
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    )
    for (const element of revealElements) observer.observe(element)
  }

  /* A subtle header shadow once the page leaves the top. */
  const header = document.getElementById('site-header')
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8)
    document.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
  }
})()

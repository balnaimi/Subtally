import { describe, expect, it } from 'vitest'
import { quickAddPrefillFromText } from './quickAdd'

describe('quickAddPrefillFromText', () => {
  it('extracts a full URL and derives a readable title', () => {
    expect(quickAddPrefillFromText('https://www.netflix.com/browse?src=clipboard')).toEqual({
      title: 'Netflix',
      website_url: 'www.netflix.com/browse?src=clipboard'
    })
  })

  it('accepts a bare domain or www link', () => {
    expect(quickAddPrefillFromText('forum.example.org')).toEqual({
      title: 'Example',
      website_url: 'forum.example.org'
    })
    expect(quickAddPrefillFromText('www.github.com')).toEqual({
      title: 'Github',
      website_url: 'www.github.com'
    })
  })

  it('finds a URL inside a copied sentence', () => {
    expect(quickAddPrefillFromText('Join me on https://news.example.co.uk/read.')).toEqual({
      title: 'Example',
      website_url: 'news.example.co.uk/read'
    })
  })

  it('uses plain text as a title when there is no URL', () => {
    expect(quickAddPrefillFromText('  GitHub Copilot  ')).toEqual({
      title: 'GitHub Copilot',
      website_url: ''
    })
  })

  it('returns empty values for empty clipboard content', () => {
    expect(quickAddPrefillFromText('   ')).toEqual({ title: '', website_url: '' })
  })
})

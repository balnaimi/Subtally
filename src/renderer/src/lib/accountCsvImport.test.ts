import { describe, expect, it } from 'vitest'
import {
  AccountCsvImportError,
  annotateImportedAccounts,
  parseAccountCsv,
  parseCsv
} from './accountCsvImport'

describe('parseCsv', () => {
  it('reads quoted commas, escaped quotes and embedded newlines', () => {
    const rows = parseCsv('name,note\r\n"GitHub, Inc.","A ""note""\nwith two lines"\r\n')
    expect(rows).toEqual([
      ['name', 'note'],
      ['GitHub, Inc.', 'A "note"\nwith two lines']
    ])
  })

  it('auto-detects a semicolon delimiter', () => {
    expect(parseCsv('Title;Website\n"News; weekly";news.example.com')).toEqual([
      ['Title', 'Website'],
      ['News; weekly', 'news.example.com']
    ])
  })
})

describe('parseAccountCsv', () => {
  it('reads a Chrome / Edge export and never returns passwords', () => {
    const parsed = parseAccountCsv(
      '\uFEFFname,url,username,password,note\r\nGitHub,https://github.com/login,me@example.com,secret-password,"Work, code"\r\nForum,forum.example.org,alice,another-secret,\r\n'
    )

    expect(parsed.format).toBe('Chrome / Edge')
    expect(parsed.rowsRead).toBe(2)
    expect(parsed.skippedRows).toBe(0)
    expect(parsed.candidates).toEqual([
      {
        title: 'GitHub',
        website_url: 'https://github.com/login',
        account_label: 'me@example.com',
        login_username: null,
        login_phone: null,
        notes: 'Work, code'
      },
      {
        title: 'Forum',
        website_url: 'https://forum.example.org',
        account_label: null,
        login_username: 'alice',
        login_phone: null,
        notes: null
      }
    ])
    expect(JSON.stringify(parsed)).not.toContain('secret-password')
    expect(JSON.stringify(parsed)).not.toContain('another-secret')
  })

  it('reads a Bitwarden export, skips non-login items, and uses the first URL', () => {
    const parsed = parseAccountCsv(
      'folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\n' +
        'Work,,login,GitHub,"Dev, work",,0,"https://github.com\nhttps://gist.github.com",dev@example.com,pw,\n' +
        'Work,,note,A safe note,,,0,,,,'
    )

    expect(parsed.format).toBe('Bitwarden')
    expect(parsed.skippedRows).toBe(1)
    expect(parsed.candidates).toEqual([
      {
        title: 'GitHub',
        website_url: 'https://github.com',
        account_label: 'dev@example.com',
        login_username: null,
        login_phone: null,
        notes: 'Dev, work'
      }
    ])
  })

  it('reads a 1Password export with semicolons and a quoted title', () => {
    const parsed = parseAccountCsv(
      'Title;Website;Username;Password;One-Time Password;Favorite;Tags;Notes\n"News; weekly";news.example.com;me@example.com;pw;;true;reading;Driven by me\n'
    )

    expect(parsed.format).toBe('1Password')
    expect(parsed.candidates[0]).toMatchObject({
      title: 'News; weekly',
      website_url: 'https://news.example.com',
      account_label: 'me@example.com',
      login_username: null,
      notes: 'Driven by me'
    })
  })

  it('derives a title from the host for Firefox exports', () => {
    const parsed = parseAccountCsv(
      'url,username,password,httpRealm,formActionOrigin,guid,timeCreated,timeLastUsed,timePasswordChanged\nhttps://forum.example.org/alice,alice,pw,Example,https://forum.example.org,guid,0,0,0'
    )

    expect(parsed.format).toBe('Firefox')
    expect(parsed.candidates[0]).toMatchObject({
      title: 'forum.example.org',
      website_url: 'https://forum.example.org/alice',
      login_username: 'alice'
    })
  })

  it('rejects files without a title or URL column', () => {
    expect(() => parseAccountCsv('first,second\none,two')).toThrow(AccountCsvImportError)
    try {
      parseAccountCsv('first,second\none,two')
    } catch (error) {
      expect((error as AccountCsvImportError).code).toBe('unsupported')
    }
  })

  it('reports empty and malformed files with stable error codes', () => {
    expect(() => parseAccountCsv('   ')).toThrow(AccountCsvImportError)
    expect(() => parseAccountCsv('name,url\n"unterminated')).toThrow(AccountCsvImportError)
  })
})

describe('annotateImportedAccounts', () => {
  const existing = [
    {
      title: 'GitHub',
      website_url: 'https://github.com',
      account_label: 'me@example.com',
      login_username: null
    },
    {
      title: 'Netflix',
      website_url: 'https://www.netflix.com',
      account_label: null,
      login_username: 'house@example.com'
    }
  ]

  it('marks matches across login fields and ignores different usernames on the same host', () => {
    const annotated = annotateImportedAccounts(
      [
        {
          title: 'GitHub login',
          website_url: 'https://www.github.com/login',
          account_label: 'me@example.com',
          login_username: null,
          login_phone: null,
          notes: null
        },
        {
          title: 'Netflix profile',
          website_url: 'https://netflix.com',
          account_label: 'house@example.com',
          login_username: null,
          login_phone: null,
          notes: null
        },
        {
          title: 'GitHub other user',
          website_url: 'https://github.com',
          account_label: 'other@example.com',
          login_username: null,
          login_phone: null,
          notes: null
        }
      ],
      existing
    )

    expect(annotated.map((row) => row.duplicate)).toEqual([true, true, false])
  })

  it('marks repeated accounts inside the incoming export', () => {
    const candidates = [
      {
        title: 'Forum',
        website_url: null,
        account_label: null,
        login_username: 'alice',
        login_phone: null,
        notes: null
      },
      {
        title: 'Forum',
        website_url: null,
        account_label: null,
        login_username: 'alice',
        login_phone: null,
        notes: null
      }
    ]

    expect(annotateImportedAccounts(candidates, []).map((row) => row.duplicate)).toEqual([
      false,
      true
    ])
  })
})

import { describe, expect, it } from 'vitest'
import {
  autoBackupHistoryPrefix,
  autoBackupStampedFilename,
  latestBackupFilename,
  manualBackupStampedFilename,
  sanitizeDeviceLabelForFilename
} from './deviceLabel'

// A non-ASCII label proves the filename sanitizer keeps Unicode letters.
const NON_ASCII_LABEL = 'Zürich'

describe('sanitizeDeviceLabelForFilename', () => {
  it('keeps non-ASCII and Latin labels', () => {
    expect(sanitizeDeviceLabelForFilename(NON_ASCII_LABEL, 'pc')).toBe(NON_ASCII_LABEL)
    expect(sanitizeDeviceLabelForFilename('Home PC', 'pc')).toBe('Home-PC')
  })

  it('strips path characters and collapses spaces', () => {
    expect(sanitizeDeviceLabelForFilename('my/laptop: test', 'fallback')).toBe('mylaptop-test')
  })

  it('falls back to hostname when empty', () => {
    expect(sanitizeDeviceLabelForFilename('', 'workstation')).toBe('workstation')
  })
})

describe('backup filenames', () => {
  const label = NON_ASCII_LABEL

  it('builds latest, auto, and manual names', () => {
    expect(latestBackupFilename(label)).toBe(`subtally-latest-${NON_ASCII_LABEL}.json`)
    expect(autoBackupStampedFilename(label, '2026-06-07T12-00-00')).toBe(
      `subtally-auto-${NON_ASCII_LABEL}-2026-06-07T12-00-00.json`
    )
    expect(manualBackupStampedFilename(label, '2026-06-07T12-00-00')).toBe(
      `subtally-manual-${NON_ASCII_LABEL}-2026-06-07T12-00-00.json`
    )
    expect(autoBackupHistoryPrefix(label)).toBe(`subtally-auto-${NON_ASCII_LABEL}-`)
  })
})

import { describe, expect, it } from 'vitest'
import { formatReleaseNotesBody } from './appUpdate'

describe('formatReleaseNotesBody', () => {
  it('drops the title and renders inline markdown as plain text', () => {
    const lines = formatReleaseNotesBody(
      '# Subtally 5.7.0\n\n### Added\n- **In-app downloads** with `Progress`.\n'
    )

    expect(lines).toEqual(['### Added', '- In-app downloads with Progress.'])
  })
})

// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Icon } from '../src/renderer/src/icons'

describe('Icon', () => {
  it('renders a fixed-size svg', () => {
    const { container } = render(<Icon name="check" size={16} />)
    const svg = container.querySelector('svg')
    expect(svg).toBeTruthy()
    expect(svg?.getAttribute('width')).toBe('16')
    expect(svg?.getAttribute('height')).toBe('16')
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24')
  })

  it('falls back to the standard size when none is given', () => {
    // A component that forgets `size` must still get a sane, fixed icon — not the
    // browser default, which is how the sidebar icons used to render huge.
    const { container } = render(<Icon name="check" />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('width')).toBe('18')
    expect(svg?.getAttribute('height')).toBe('18')
  })

  it('never takes its size from a stylesheet class', () => {
    const { container } = render(<Icon name="check" className="sq-s16 grow-0" />)
    const svg = container.querySelector('svg')
    // The class is carried through for layout, but the size stays on the element.
    expect(svg?.getAttribute('class')).toBe('sq-s16 grow-0')
    expect(svg?.getAttribute('width')).toBe('18')
    expect(svg?.getAttribute('height')).toBe('18')
  })

  it('uses the standard stroke width and carries no stroke of its own colour', () => {
    const { container } = render(<Icon name="globe" />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('stroke-width')).toBe('1.8')
    expect(svg?.getAttribute('stroke')).toBe('currentColor')
  })
})

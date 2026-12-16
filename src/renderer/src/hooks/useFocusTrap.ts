import { useEffect, useRef, type RefObject } from 'react'

/** Elements that can hold focus inside a dialog, in tab order. */
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

function focusableWithin(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.hasAttribute('inert') && el.offsetParent !== null
  )
}

/**
 * Keeps keyboard focus inside an open dialog.
 *
 * Before this, `Tab` walked straight out of a modal and into the page behind it:
 * the dialog was marked `aria-modal="true"` but nothing enforced it, so a
 * keyboard user could end up typing into a form they could not see. The hook also
 * moves focus into the dialog on open and gives it back to whatever opened it.
 *
 * Returns the ref to attach to the dialog element itself (it gets `tabIndex={-1}`
 * so it can hold focus when the dialog has no focusable child yet).
 */
export function useFocusTrap<T extends HTMLElement>(active: boolean): RefObject<T | null> {
  const ref = useRef<T | null>(null)

  useEffect(() => {
    if (!active) return
    const container = ref.current
    if (!container) return

    const previous = document.activeElement as HTMLElement | null

    // Move focus in: the first control, or the dialog itself while it renders.
    const initial = focusableWithin(container)
    ;(initial[0] ?? container).focus()

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Tab') return
      const node = ref.current
      if (!node) return
      const items = focusableWithin(node)
      if (items.length === 0) {
        event.preventDefault()
        node.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const current = document.activeElement as HTMLElement | null
      // Focus that escaped the dialog (or sits on the container) is pulled back in.
      if (current === null || !node.contains(current)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
        return
      }
      if (event.shiftKey && current === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && current === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      // Give focus back to the trigger, when it is still in the document.
      if (previous && document.contains(previous)) previous.focus()
    }
  }, [active])

  return ref
}

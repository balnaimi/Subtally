// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import userEvent from '@testing-library/user-event'
import {
  createTestDb,
  installApi,
  renderWithProviders,
  setLanguage,
  text,
  type TestDb
} from './harness'
import { NewSubscriptionPage } from '../src/renderer/src/pages/NewSubscriptionPage'
import { ConfirmDialog } from '../src/renderer/src/components/ConfirmDialog'

/** Minimal host: a trigger plus a ConfirmDialog, the app's most used dialog. */
function ConfirmDialogHarness(): React.ReactElement {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        open dialog
      </button>
      <button type="button">outside control</button>
      <ConfirmDialog
        open={open}
        title="Delete this account?"
        message="This cannot be undone."
        onCancel={() => setOpen(false)}
        onConfirm={() => setOpen(false)}
      />
    </div>
  )
}

let db: TestDb

beforeEach(async () => {
  db = createTestDb()
  installApi(db)
  await setLanguage('en')
})

afterEach(() => {
  cleanup()
  db.close()
})

/**
 * Every form control must have an accessible name: a screen reader (and
 * `getByLabelText`) has nothing to announce otherwise.
 */
describe('form accessibility', () => {
  it('associates each visible label with its input', async () => {
    renderWithProviders(<NewSubscriptionPage />, { route: '/new' })

    // Fields that exist in the default (free account) state.
    for (const key of ['form.freeTitle', 'form.website', 'form.loginUsername', 'form.notes']) {
      const control = await screen.findByLabelText(text(key))
      expect(control.tagName.toLowerCase()).toMatch(/input|select|textarea/)
    }

    // Switching to a paid account reveals the amount field, which must be
    // labelled as well.
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: text('form.accountPayPaid') }))
    const amount = await screen.findByLabelText(text('form.amount'))
    expect(amount.tagName.toLowerCase()).toBe('input')
  })

  it('gives every control in the form a unique id', async () => {
    renderWithProviders(<NewSubscriptionPage />, { route: '/new' })
    await screen.findByLabelText(text('form.website'))

    const ids = Array.from(document.querySelectorAll('[id]')).map((el) => el.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

/**
 * Modal dialogs.
 *
 * They all declare `aria-modal="true"`, so the keyboard has to behave that way:
 * Tab stays inside the dialog, focus lands in it when it opens, and it goes back
 * to whatever opened it on close. Before `useFocusTrap`, Tab walked out of the
 * dialog and into the page behind it.
 */
describe('dialog accessibility', () => {
  function focusables(container: HTMLElement): HTMLElement[] {
    return Array.from(
      container.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    )
  }

  it('keeps Tab inside an open dialog and wraps at both ends', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ConfirmDialogHarness />)

    await user.click(screen.getByRole('button', { name: 'open dialog' }))
    const dialog = await screen.findByRole('dialog')
    const items = focusables(dialog)
    expect(items.length).toBeGreaterThan(1)

    // Focus starts inside.
    expect(dialog.contains(document.activeElement)).toBe(true)

    // Walk forward past the last control; focus must wrap to the first.
    for (let i = 0; i < items.length; i += 1) await user.tab()
    expect(dialog.contains(document.activeElement)).toBe(true)

    // …and backwards past the first, to the last.
    await user.tab({ shift: true })
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it('gives focus back to the control that opened the dialog', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ConfirmDialogHarness />)

    const trigger = screen.getByRole('button', { name: 'open dialog' })
    trigger.focus()
    await user.click(trigger)
    await screen.findByRole('dialog')

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(trigger)
  })

  it('marks the dialog as modal and names it for assistive tech', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ConfirmDialogHarness />)
    await user.click(screen.getByRole('button', { name: 'open dialog' }))

    const dialog = await screen.findByRole('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    const labelledBy = dialog.getAttribute('aria-labelledby')
    expect(labelledBy).toBeTruthy()
    expect(document.getElementById(labelledBy as string)?.textContent).toBeTruthy()
  })

  it('pulls focus back in when it has escaped the dialog', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ConfirmDialogHarness />)
    await user.click(screen.getByRole('button', { name: 'open dialog' }))
    const dialog = await screen.findByRole('dialog')

    // Simulate focus escaping (a click on the backdrop, a browser quirk, …).
    document.body.focus()
    await user.tab()

    expect(dialog.contains(document.activeElement)).toBe(true)
  })
})

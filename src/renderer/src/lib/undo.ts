/**
 * A one-slot undo buffer for destructive actions.
 *
 * Only the most recent action is offered: a toast with a single «Undo» button is
 * a familiar pattern, and keeping a longer history would invite the user to undo
 * something they have already moved on from. The entry holds the inverse work as
 * a closure, so it lives only in memory and disappears when the window closes.
 */

export interface UndoEntry {
  /** i18n key naming what happened, e.g. `undo.accountDeleted`. */
  labelKey: string
  /** Optional user-visible detail, e.g. the account title. */
  detail?: string
  /** Applies the inverse. Throwing leaves the entry in place to retry. */
  run: () => Promise<void>
}

let current: UndoEntry | null = null
let revision = 0
const listeners = new Set<() => void>()

function emit(): void {
  revision += 1
  for (const listener of listeners) listener()
}

/** Offers an action for undo, replacing any previous one. */
export function offerUndo(entry: UndoEntry): void {
  current = entry
  emit()
}

/** Stable snapshot for `useSyncExternalStore`: changes whenever the entry does. */
export function undoRevision(): number {
  return revision
}

export function getUndoEntry(): UndoEntry | null {
  return current
}

export function subscribeUndo(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Drops the offer without running it (toast timed out or user dismissed it). */
export function dismissUndo(): void {
  if (current === null) return
  current = null
  emit()
}

/**
 * Runs the offered inverse and clears it. On failure the entry stays so the user
 * can try again, and the error propagates to the caller for display.
 */
export async function runUndo(): Promise<void> {
  const entry = current
  if (!entry) return
  await entry.run()
  // Only clear if nothing else was offered while the restore was running.
  if (current === entry) {
    current = null
    emit()
  }
}

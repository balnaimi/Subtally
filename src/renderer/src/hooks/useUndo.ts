import { useCallback, useSyncExternalStore } from 'react'
import { dismissUndo, getUndoEntry, runUndo, subscribeUndo, undoRevision } from '../lib/undo'

/** Reads the current undo offer and exposes the actions the toast needs. */
export function useUndo(): {
  entry: ReturnType<typeof getUndoEntry>
  undo: () => Promise<void>
  dismiss: () => void
} {
  const revision = useSyncExternalStore(subscribeUndo, undoRevision, undoRevision)
  const entry = getUndoEntry()
  // `revision` changes on every offer/dismiss, so the entry read above is fresh.
  void revision

  const undo = useCallback(async () => {
    await runUndo()
  }, [])

  const dismiss = useCallback(() => dismissUndo(), [])

  return { entry, undo, dismiss }
}

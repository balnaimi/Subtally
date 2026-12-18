/**
 * Undoable wrappers around the app's destructive repository calls.
 *
 * Each wrapper captures the affected rows *first*, performs the real delete, then
 * offers the inverse to the undo toast. Call sites use these instead of the raw
 * repo functions so nothing irreversible can happen from the UI.
 */

import {
  deleteCategory,
  deleteCreditCard,
  deleteSubscription,
  deleteTag,
  deleteWalletMethod,
  mergeSubscriptionInto
} from '../db/repo'
import { getDb } from '../db/database'
import { offerUndo } from './undo'
import {
  applyUndoSnapshot,
  captureAccount,
  captureAccountRows,
  captureMerge,
  captureRows,
  type UndoSnapshot
} from './undoSnapshots'
import { removeTagFromString } from './tags'
import { removeTrashEntry, saveTrashedAccount } from './trash'

async function ids(query: string, params: unknown[] = []): Promise<number[]> {
  const db = await getDb()
  const rows = await db.select<{ id: number }>(query, params)
  return rows.map((r) => r.id)
}

function withoutEmpty(restores: UndoSnapshot['restores']): UndoSnapshot['restores'] {
  return restores.filter((r) => r.rows.length > 0)
}

/** Deletes an account with its payment history and audit trail. */
export async function deleteAccountUndoably(id: number, title: string): Promise<void> {
  const snapshot = await captureAccount(id)
  let trashId: string | null = null
  try {
    trashId = await saveTrashedAccount(snapshot, title)
  } catch {
    // A deletion must still work if the local trash cannot be written.
  }
  try {
    await deleteSubscription(id)
  } catch (error) {
    if (trashId) {
      try {
        await removeTrashEntry(trashId)
      } catch {
        /* ignore cleanup failure and rethrow the delete error */
      }
    }
    throw error
  }
  offerUndo({
    labelKey: 'undo.accountDeleted',
    detail: title,
    run: async () => {
      await applyUndoSnapshot(snapshot)
      if (trashId) {
        try {
          await removeTrashEntry(trashId)
        } catch {
          /* the conflict check still protects against restoring it twice */
        }
      }
    }
  })
}

/** Merges two accounts, remembering both sides because payments move between them. */
export async function mergeAccountsUndoably(
  keepId: number,
  mergeId: number,
  keepTitle: string
): Promise<void> {
  const snapshot = await captureMerge(keepId, mergeId)
  await mergeSubscriptionInto(keepId, mergeId)
  offerUndo({
    labelKey: 'undo.accountMerged',
    detail: keepTitle,
    run: () => applyUndoSnapshot(snapshot)
  })
}

/** Deletes a category and re-links the accounts it was cleared from. */
export async function deleteCategoryUndoably(id: number, name: string): Promise<void> {
  const snapshot: UndoSnapshot = {
    restores: withoutEmpty([
      { table: 'categories', rows: await captureRows('categories', [id]) },
      await captureAccountRows(
        await ids('SELECT id FROM subscriptions WHERE category_id = $1', [id])
      )
    ]),
    removes: []
  }
  await deleteCategory(id)
  offerUndo({
    labelKey: 'undo.categoryDeleted',
    detail: name,
    run: () => applyUndoSnapshot(snapshot)
  })
}

/** Deletes a tag and restores the tag text it stripped from accounts. */
export async function deleteTagUndoably(id: number, name: string): Promise<void> {
  const rows = await captureRows('tags', [id])
  const db = await getDb()
  const candidates = await db.select<{ id: number; tags: string | null }>(
    "SELECT id, tags FROM subscriptions WHERE tags IS NOT NULL AND TRIM(tags) != ''"
  )
  // Exactly the rows the delete will rewrite.
  const affected = candidates
    .filter((s) => removeTagFromString(s.tags, name) !== s.tags)
    .map((s) => s.id)

  const snapshot: UndoSnapshot = {
    restores: withoutEmpty([{ table: 'tags', rows }, await captureAccountRows(affected)]),
    removes: []
  }
  await deleteTag(id)
  offerUndo({
    labelKey: 'undo.tagDeleted',
    detail: name,
    run: () => applyUndoSnapshot(snapshot)
  })
}

/** Deletes a card, restoring the wallets and accounts it was unlinked from. */
export async function deleteCardUndoably(id: number, label: string): Promise<void> {
  const snapshot: UndoSnapshot = {
    restores: withoutEmpty([
      { table: 'credit_cards', rows: await captureRows('credit_cards', [id]) },
      await captureAccountRows(
        await ids('SELECT id FROM subscriptions WHERE credit_card_id = $1', [id])
      ),
      {
        table: 'wallet_methods',
        rows: await captureRows(
          'wallet_methods',
          await ids('SELECT id FROM wallet_methods WHERE linked_card_id = $1', [id])
        )
      }
    ]),
    removes: []
  }
  await deleteCreditCard(id)
  offerUndo({
    labelKey: 'undo.methodDeleted',
    detail: label,
    run: () => applyUndoSnapshot(snapshot)
  })
}

/** Deletes a wallet, restoring the accounts it was unlinked from. */
export async function deleteWalletUndoably(id: number, label: string): Promise<void> {
  const snapshot: UndoSnapshot = {
    restores: withoutEmpty([
      { table: 'wallet_methods', rows: await captureRows('wallet_methods', [id]) },
      await captureAccountRows(
        await ids('SELECT id FROM subscriptions WHERE wallet_method_id = $1', [id])
      )
    ]),
    removes: []
  }
  await deleteWalletMethod(id)
  offerUndo({
    labelKey: 'undo.methodDeleted',
    detail: label,
    run: () => applyUndoSnapshot(snapshot)
  })
}

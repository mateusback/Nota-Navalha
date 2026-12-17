import { getMember, MEMBERS } from '@/data/members'
import { STATUS_BY_ID } from '@/data/statuses'
import { SHELVES } from '@/lib/lists'
import { createId } from '@/lib/id'
import type { Game, GamePatch, HistoryEntry, HistoryKind } from '@/types'

export const HISTORY_LIMIT = 500
const COALESCE_MS = 60_000

export function entry(
  game: Pick<Game, 'id' | 'title'> | null,
  kind: HistoryKind,
  message: string,
  memberId?: string,
): HistoryEntry {
  return {
    memberId,
    id: createId(),
    gameId: game?.id ?? null,
    gameTitle: game?.title ?? '',
    kind,
    message,
    at: new Date().toISOString(),
  }
}

/** Describes what changed between a game and a patch, one entry per concern. */
export function describePatch(game: Game, patch: GamePatch): HistoryEntry[] {
  const out: HistoryEntry[] = []
  const changed = <K extends keyof GamePatch>(key: K) =>
    key in patch && JSON.stringify(patch[key]) !== JSON.stringify(game[key as keyof Game])

  if (changed('status') && patch.status) {
    out.push(entry(game, 'status', `Status: ${STATUS_BY_ID[patch.status].label}`))
  }
  if (changed('review')) out.push(entry(game, 'review', 'Review atualizada'))
  if (changed('favorite')) {
    out.push(entry(game, 'favorite', patch.favorite ? 'Marcado como favorito' : 'Removido dos favoritos'))
  }
  if (changed('lists') && patch.lists) {
    for (const m of MEMBERS) {
      const before = game.lists?.[m.id] ?? {}
      const after = patch.lists[m.id] ?? {}
      const name = getMember(m.id)?.name ?? m.id
      if (!!before.favorite !== !!after.favorite) {
        out.push(entry(game, 'favorite', after.favorite ? `${name} favoritou` : `${name} tirou dos favoritos`, m.id))
      }
      if (before.shelf !== after.shelf) {
        const shelf = SHELVES.find((s) => s.id === after.shelf)?.label
        out.push(entry(game, 'list', shelf ? `${name}: ${shelf}` : `${name} tirou da estante`, m.id))
      }
    }
  }
  if (changed('promise')) {
    out.push(entry(game, 'promise', patch.promise ? `Promessa de ${patch.promise.year}` : 'Promessa removida'))
  }
  const others = (Object.keys(patch) as (keyof GamePatch)[]).filter(
    (k) => !['status', 'review', 'reviewBy', 'favorite', 'lists', 'promise', 'ratings', 'updatedAt'].includes(k) && changed(k),
  )
  if (others.length) out.push(entry(game, 'edited', 'Informações editadas'))
  return out
}

/**
 * Prepends entries, merging repeated edits of the same kind on the same game
 * (dragging an avatar around should not flood the log). A merged entry keeps
 * the id of the one it replaces, so the backend updates instead of inserting.
 * Returns the new list and the entries that must be persisted.
 */
export function appendHistory(
  history: HistoryEntry[],
  entries: HistoryEntry[],
): { history: HistoryEntry[]; changed: HistoryEntry[] } {
  let next = history
  const changed: HistoryEntry[] = []
  for (const e of entries) {
    const last = next[0]
    const mergeable =
      last &&
      last.gameId === e.gameId &&
      last.kind === e.kind &&
      last.memberId === e.memberId &&
      e.kind !== 'added' &&
      new Date(e.at).getTime() - new Date(last.at).getTime() < COALESCE_MS
    const saved = mergeable ? { ...e, id: last.id } : e
    next = mergeable ? [saved, ...next.slice(1)] : [saved, ...next]
    changed.push(saved)
  }
  return { history: next.slice(0, HISTORY_LIMIT), changed }
}

/** Inserts or replaces an entry that arrived from another device. */
export function mergeHistoryEntry(history: HistoryEntry[], incoming: HistoryEntry): HistoryEntry[] {
  return [incoming, ...history.filter((h) => h.id !== incoming.id)]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, HISTORY_LIMIT)
}

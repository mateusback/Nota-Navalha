import { MEMBERS, type MemberId } from '@/data/members'
import { isFinished } from '@/data/statuses'
import type { Game, HostLists, MemberLists, Shelf } from '@/types'

/** The four lists of the library, per person. */
export type LibraryList = 'favorites' | Shelf

export const LIBRARY_LISTS: readonly { id: LibraryList; label: string; empty: string }[] = [
  { id: 'favorites', label: 'Favoritos', empty: 'Nenhum favorito ainda.' },
  { id: 'wishlist', label: 'Wishlist', empty: 'Nada na wishlist ainda.' },
  { id: 'completed', label: 'Zerados', empty: 'Nenhum jogo zerado ainda.' },
  { id: 'backlog', label: 'Backlog', empty: 'Backlog vazio. Milagre.' },
]

export const SHELVES: readonly { id: Shelf; label: string }[] = [
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'backlog', label: 'Backlog' },
  { id: 'completed', label: 'Zerado' },
]

const SHELF_IDS = new Set<string>(SHELVES.map((s) => s.id))

export function memberLists(game: Pick<Game, 'lists'>, member: MemberId): MemberLists {
  return game.lists[member] ?? {}
}

export function inList(game: Pick<Game, 'lists'>, member: MemberId, list: LibraryList): boolean {
  const lists = memberLists(game, member)
  return list === 'favorites' ? !!lists.favorite : lists.shelf === list
}

/** Applies a change to one person's lists, dropping empty entries so the data stays small. */
export function withListChange(lists: HostLists, member: MemberId, change: MemberLists): HostLists {
  const merged: MemberLists = { ...lists[member], ...change }
  const clean: MemberLists = {}
  if (merged.favorite) clean.favorite = true
  if (merged.shelf) clean.shelf = merged.shelf
  const next = { ...lists }
  if (Object.keys(clean).length) next[member] = clean
  else delete next[member]
  return next
}

/** Merges two sets of lists (used when an existing game is added again from a list). */
export function mergeLists(base: HostLists, extra: HostLists | undefined): HostLists {
  let out = base
  for (const [member, change] of Object.entries(extra ?? {})) {
    if (change) out = withListChange(out, member as MemberId, change)
  }
  return out
}

export function listCounts(games: Game[], member: MemberId): Record<LibraryList, number> {
  const counts = { favorites: 0, wishlist: 0, completed: 0, backlog: 0 }
  for (const g of games) {
    const lists = memberLists(g, member)
    if (lists.favorite) counts.favorites++
    if (lists.shelf) counts[lists.shelf]++
  }
  return counts
}

/** Accepts anything from storage or an imported backup. */
export function normalizeLists(value: unknown): HostLists {
  if (!value || typeof value !== 'object') return {}
  const out: HostLists = {}
  for (const m of MEMBERS) {
    const raw = (value as Record<string, unknown>)[m.id] as Record<string, unknown> | undefined
    if (!raw || typeof raw !== 'object') continue
    const entry: MemberLists = {}
    if (raw.favorite === true) entry.favorite = true
    if (typeof raw.shelf === 'string' && SHELF_IDS.has(raw.shelf)) entry.shelf = raw.shelf as Shelf
    if (Object.keys(entry).length) out[m.id] = entry
  }
  return out
}

/**
 * Grading a game means having played it: it lands on that host's "Zerados"
 * (moving it off their backlog or wishlist). Returns null when nothing changes.
 */
export function listsAfterRating(game: Pick<Game, 'lists'>, member: MemberId): HostLists | null {
  if (memberLists(game, member).shelf === 'completed') return null
  return withListChange(game.lists, member, { shelf: 'completed' })
}

/**
 * Promises feed the promiser's library: finished → "Zerados"; a new or ongoing
 * promise not on any shelf yet → "Backlog". Returns null when nothing changes.
 */
export function listsAfterPromise(game: Pick<Game, 'lists' | 'promise' | 'status'>): HostLists | null {
  const member = game.promise?.member
  if (!member) return null
  const shelf = memberLists(game, member).shelf
  if (isFinished(game.status)) return shelf === 'completed' ? null : withListChange(game.lists, member, { shelf: 'completed' })
  return shelf ? null : withListChange(game.lists, member, { shelf: 'backlog' })
}

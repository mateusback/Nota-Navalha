import { BOARD_SIZE } from '@/data/board'
import { normalizeGame } from '@/lib/game'
import { clampPosition } from '@/lib/grade'
import { storage } from '@/services/storage'
import type { BoardPosition, Game, HistoryEntry, VoteSummary } from '@/types'
import type { JournalData, JournalRepository } from './types'

const KEY = 'journal-v2'
/** Storage of the first version (one shared position per game, zustand persist format). */
const LEGACY_KEY = 'journal'
const VOTES_KEY = 'votes'
const HISTORY_LIMIT = 500

interface Stored {
  games: Record<string, Game>
  history: HistoryEntry[]
}

type StoredVotes = Record<string, Record<string, BoardPosition>>

async function read<T>(key: string, fallback: T): Promise<T> {
  const raw = await storage.getItem(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/** Single-user repository backed by localStorage. Used when Supabase is not configured. */
export function createLocalRepository(): JournalRepository {
  const load = async (): Promise<Stored> => {
    const current = await read<Stored | null>(KEY, null)
    if (current) return current
    // First run after the per-host update: bring over the old single-user journal.
    const legacy = await read<{ state?: Partial<Stored> } | null>(LEGACY_KEY, null)
    return { games: legacy?.state?.games ?? {}, history: legacy?.state?.history ?? [] }
  }
  const save = async (data: Stored) => {
    await storage.setItem(KEY, JSON.stringify(data))
  }
  // Read-modify-write calls run one after another, so concurrent writes
  // (a rating plus its history entry) never overwrite each other.
  let queue: Promise<unknown> = Promise.resolve()
  const update = (fn: (data: Stored) => void): Promise<void> => {
    const run = queue.then(async () => {
      const data = await load()
      fn(data)
      await save(data)
    })
    queue = run.catch(() => undefined)
    return run
  }

  return {
    kind: 'local',
    requiresPassword: false,

    async load(): Promise<JournalData> {
      const data = await load()
      return {
        games: Object.values(data.games).map((g) => normalizeGame(g as unknown as Record<string, unknown>)),
        history: data.history,
      }
    },
    subscribe: () => () => undefined,
    verifyPassword: async () => true,

    upsertGame: (game) => update((d) => void (d.games[game.id] = game)),
    patchGame: (id, patch) =>
      update((d) => {
        const current = d.games[id]
        if (current) d.games[id] = { ...current, ...patch, ratings: current.ratings, updatedAt: new Date().toISOString() }
      }),
    setRating: (id, member, position) =>
      update((d) => {
        const current = d.games[id]
        if (!current) return
        const ratings = { ...current.ratings }
        if (position) ratings[member] = clampPosition(position)
        else delete ratings[member]
        d.games[id] = { ...current, ratings, updatedAt: new Date().toISOString() }
      }),
    deleteGame: (id) => update((d) => void delete d.games[id]),
    appendHistory: (entries) =>
      update((d) => {
        const ids = new Set(entries.map((e) => e.id))
        d.history = [...entries, ...d.history.filter((h) => !ids.has(h.id))]
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, HISTORY_LIMIT)
      }),
    replaceAll: async (snapshot) =>
      save({ games: Object.fromEntries(snapshot.games.map((g) => [g.id, g])), history: snapshot.history }),

    async castVote(gameId, voterId, position) {
      const votes = await read<StoredVotes>(VOTES_KEY, {})
      const forGame = { ...votes[gameId] }
      if (position) forGame[voterId] = clampPosition(position)
      else delete forGame[voterId]
      votes[gameId] = forGame
      await storage.setItem(VOTES_KEY, JSON.stringify(votes))
    },
    async voteSummary(gameId, voterId): Promise<VoteSummary> {
      const forGame = (await read<StoredVotes>(VOTES_KEY, {}))[gameId] ?? {}
      const counts = new Map<string, number>()
      for (const p of Object.values(forGame)) {
        const key = `${Math.min(Math.floor(p.y * BOARD_SIZE), 9)}:${Math.min(Math.floor(p.x * BOARD_SIZE), 9)}`
        counts.set(key, (counts.get(key) ?? 0) + 1)
      }
      return {
        total: Object.keys(forGame).length,
        cells: [...counts].map(([key, count]) => {
          const [row, col] = key.split(':').map(Number)
          return { row, col, count }
        }),
        mine: forGame[voterId] ?? null,
      }
    },
  }
}

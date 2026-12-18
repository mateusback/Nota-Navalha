import { BOARD_SIZE } from '@/data/board'
import { normalizeGame } from '@/lib/game'
import { clampPosition } from '@/lib/grade'
import { storage } from '@/services/storage'
import { getVoterId } from '@/services/voter'
import { normalizeAwards, withChoice } from '@/lib/awards'
import type { AwardsState, AwardVotes, BoardPosition, Game, HistoryEntry, VoteSummary } from '@/types'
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
    login: async () => 'local',
    logout: async () => undefined,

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

    async castVote(gameId, position) {
      const voterId = await getVoterId()
      const votes = await read<StoredVotes>(VOTES_KEY, {})
      const forGame = { ...votes[gameId] }
      if (position) forGame[voterId] = clampPosition(position)
      else delete forGame[voterId]
      votes[gameId] = forGame
      await storage.setItem(VOTES_KEY, JSON.stringify(votes))
    },
    async voteSummary(gameId): Promise<VoteSummary> {
      const voterId = await getVoterId()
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

    async loadAwards(year) {
      return normalizeAwards((await read<Record<string, unknown>>(AWARDS_KEY, {}))[year])
    },
    setAwardPick: (year, member, category, nominee) =>
      updateAwards(year, (s) => ({ ...s, picks: { ...s.picks, [member]: withChoice(s.picks[member], category, nominee) } })),
    setAwardWinner: (year, category, nominee) => updateAwards(year, (s) => ({ ...s, winners: withChoice(s.winners, category, nominee) })),
    setAwardCovers: (year, covers) => updateAwards(year, (s) => ({ ...s, covers: { ...s.covers, ...covers } })),
    async castAwardVote(year, category, nominee) {
      const voterId = await getVoterId()
      const all = await read<StoredAwardVotes>(AWARD_VOTES_KEY, {})
      const forCat = { ...all[year]?.[category] }
      if (nominee) forCat[voterId] = nominee
      else delete forCat[voterId]
      all[year] = { ...all[year], [category]: forCat }
      await storage.setItem(AWARD_VOTES_KEY, JSON.stringify(all))
    },
    async awardVotes(year): Promise<AwardVotes> {
      const voterId = await getVoterId()
      const forYear = (await read<StoredAwardVotes>(AWARD_VOTES_KEY, {}))[year] ?? {}
      const out: AwardVotes = { counts: {}, mine: {} }
      for (const [category, byVoter] of Object.entries(forYear)) {
        for (const [voter, nominee] of Object.entries(byVoter)) {
          out.counts[category] = { ...out.counts[category], [nominee]: (out.counts[category]?.[nominee] ?? 0) + 1 }
          if (voter === voterId) out.mine[category] = nominee
        }
      }
      return out
    },
    async clearPublicVotes(scope, year) {
      if (scope === 'navalha') {
        const all = await read<StoredVotes>(VOTES_KEY, {})
        const n = Object.values(all).reduce((sum, byVoter) => sum + Object.keys(byVoter).length, 0)
        await storage.setItem(VOTES_KEY, JSON.stringify({}))
        return n
      }
      const all = await read<StoredAwardVotes>(AWARD_VOTES_KEY, {})
      let n = 0
      for (const y of Object.keys(all)) {
        if (year !== null && Number(y) !== year) continue
        for (const byVoter of Object.values(all[y])) n += Object.keys(byVoter).length
        delete all[y]
      }
      await storage.setItem(AWARD_VOTES_KEY, JSON.stringify(all))
      return n
    },
  }
}

const AWARDS_KEY = 'awards'
const AWARD_VOTES_KEY = 'award-votes'
type StoredAwardVotes = Record<string, Record<string, Record<string, string>>>

async function updateAwards(year: number, fn: (state: AwardsState) => AwardsState) {
  const all = await read<Record<string, unknown>>(AWARDS_KEY, {})
  all[year] = fn(normalizeAwards(all[year]))
  await storage.setItem(AWARDS_KEY, JSON.stringify(all))
}

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { createGame, isSameGame, normalizeGame } from '@/lib/game'
import { clampPosition } from '@/lib/grade'
import { storage, STORAGE_KEYS } from '@/services/storage'
import type { BoardPosition, Game, GameDraft, GamePatch, HistoryEntry, JournalSnapshot } from '@/types'
import { appendHistory, describePatch, entry } from './history'

interface JournalState {
  games: Record<string, Game>
  history: HistoryEntry[]
}

interface JournalActions {
  /** Adds a game, or returns the existing one when it is already in the library. */
  addGame(draft: GameDraft): { game: Game; created: boolean }
  updateGame(id: string, patch: GamePatch): void
  setPosition(id: string, position: BoardPosition | null): void
  removeGame(id: string): void
  replaceAll(snapshot: JournalSnapshot): void
  clearAll(): void
}

export type JournalStore = JournalState & JournalActions

const initialState: JournalState = { games: {}, history: [] }

export const useJournalStore = create<JournalStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      addGame(draft) {
        const existing = Object.values(get().games).find((g) => isSameGame(g, draft))
        if (existing) return { game: existing, created: false }
        const game = createGame(draft)
        set((s) => ({
          games: { ...s.games, [game.id]: game },
          history: appendHistory(s.history, [entry(game, 'added', 'Adicionado à biblioteca')]),
        }))
        return { game, created: true }
      },

      updateGame(id, patch) {
        const current = get().games[id]
        if (!current) return
        const entries = describePatch(current, patch)
        const updated: Game = { ...current, ...patch, id, updatedAt: new Date().toISOString() }
        set((s) => ({
          games: { ...s.games, [id]: updated },
          history: appendHistory(s.history, entries),
        }))
      },

      setPosition(id, position) {
        get().updateGame(id, { position: position ? clampPosition(position) : null })
      },

      removeGame(id) {
        const game = get().games[id]
        if (!game) return
        set((s) => {
          const { [id]: _removed, ...games } = s.games
          return { games, history: appendHistory(s.history, [entry(game, 'removed', 'Removido da biblioteca')]) }
        })
      },

      replaceAll(snapshot) {
        const games = Object.fromEntries(snapshot.games.map((g) => [g.id, g]))
        set({
          games,
          history: appendHistory(snapshot.history, [
            entry(null, 'imported', `Backup importado (${snapshot.games.length} jogos)`),
          ]),
        })
      },

      clearAll() {
        set(initialState)
      },
    }),
    {
      name: STORAGE_KEYS.journal,
      version: 1,
      storage: createJSONStorage(() => storage),
      partialize: ({ games, history }) => ({ games, history }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<JournalState>
        const games = Object.fromEntries(
          Object.values(p.games ?? {}).map((g) => {
            const game = normalizeGame(g as unknown as Record<string, unknown>)
            return [game.id, game]
          }),
        )
        return { ...current, games, history: p.history ?? [] }
      },
    },
  ),
)

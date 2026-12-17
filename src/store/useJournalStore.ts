import { create } from 'zustand'
import { listsAfterPromise, listsAfterRating } from '@/lib/lists'
import { getMember, type MemberId } from '@/data/members'
import { createGame, isSameGame } from '@/lib/game'
import { clampPosition, formatGrade, positionToGrade } from '@/lib/grade'
import { repository, RepositoryError } from '@/services/repository'
import { cancelNotaNotice, notifyReview, scheduleNotaNotice } from '@/services/telegram'
import type { BoardPosition, Game, GameDraft, GamePatch, HistoryEntry, JournalSnapshot } from '@/types'
import { getEditPassword, useEditorStore } from './useEditorStore'
import { appendHistory, describePatch, entry, mergeHistoryEntry } from './history'
import { useUiStore } from './useUiStore'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface JournalState {
  games: Record<string, Game>
  history: HistoryEntry[]
  status: Status
  error?: string
}

interface JournalActions {
  /** Loads everything and listens to changes made by others. Call once. */
  init(): () => void
  reload(): Promise<void>
  /** Adds a game, or returns the existing one when it is already in the library. */
  addGame(draft: GameDraft): { game: Game; created: boolean }
  updateGame(id: string, patch: GamePatch): void
  setRating(id: string, member: MemberId, position: BoardPosition | null): void
  removeGame(id: string): void
  replaceAll(snapshot: JournalSnapshot): Promise<void>
}

export type JournalStore = JournalState & JournalActions

const byId = (games: Game[]) => Object.fromEntries(games.map((g) => [g.id, g]))

export const useJournalStore = create<JournalStore>()((set, get) => {
  /**
   * Optimistic write: the UI changes immediately; if the backend refuses,
   * the user is told and the journal is reloaded from the source of truth.
   */
  function write(task: (password: string) => Promise<unknown>) {
    task(getEditPassword()).catch((error: Error) => {
      if (error instanceof RepositoryError && error.code === 'invalid-password') useEditorStore.getState().lock()
      useUiStore.getState().toast(`Não foi possível salvar: ${error.message}`, { tone: 'error' })
      void get().reload()
    })
  }

  function log(entries: HistoryEntry[]) {
    if (!entries.length) return
    const { history, changed } = appendHistory(get().history, entries)
    set({ history })
    write((password) => repository.appendHistory(changed, password))
  }

  return {
    games: {},
    history: [],
    status: 'idle',

    init() {
      void get().reload()
      return repository.subscribe({
        onGame: (game) => set((s) => ({ games: { ...s.games, [game.id]: game } })),
        onGameDeleted: (id) =>
          set((s) => {
            const { [id]: _removed, ...games } = s.games
            return { games }
          }),
        onHistory: (incoming) => set((s) => ({ history: mergeHistoryEntry(s.history, incoming) })),
      })
    },

    async reload() {
      if (get().status !== 'ready') set({ status: 'loading' })
      try {
        const { games, history } = await repository.load()
        set({ games: byId(games), history, status: 'ready', error: undefined })
      } catch (error) {
        set({ status: 'error', error: (error as Error).message })
      }
    },

    addGame(draft) {
      const existing = Object.values(get().games).find((g) => isSameGame(g, draft))
      if (existing) return { game: existing, created: false }
      const game = createGame(draft)
      set((s) => ({ games: { ...s.games, [game.id]: game } }))
      write((password) => repository.upsertGame(game, password))
      log([entry(game, 'added', 'Adicionado à biblioteca')])
      // Added as a promise: straight onto the promiser's shelf.
      const lists = listsAfterPromise(game)
      if (lists) get().updateGame(game.id, { lists })
      return { game, created: true }
    },

    updateGame(id, patch) {
      const current = get().games[id]
      if (!current) return
      const { ratings: _ignored, ...safePatch } = patch
      // A promise set or finished here also updates the promiser's library.
      if (!('lists' in safePatch) && ('promise' in safePatch || 'status' in safePatch)) {
        const lists = listsAfterPromise({ ...current, ...safePatch })
        if (lists) safePatch.lists = lists
      }
      const updatedAt = new Date().toISOString()
      const updated = { ...current, ...safePatch, id, updatedAt }
      set((s) => ({ games: { ...s.games, [id]: updated } }))
      write((password) => repository.patchGame(id, { ...safePatch, updatedAt }, password))
      log(describePatch(current, safePatch))
      // Primeira review do jogo: avisa o grupo.
      if ('review' in safePatch && !current.review?.trim() && updated.review?.trim()) {
        notifyReview(updated, getEditPassword())
      }
    },

    setRating(id, member, position) {
      const current = get().games[id]
      if (!current) return
      const ratings = { ...current.ratings }
      if (position) ratings[member] = clampPosition(position)
      else delete ratings[member]
      set((s) => ({ games: { ...s.games, [id]: { ...current, ratings, updatedAt: new Date().toISOString() } } }))
      write((password) => repository.setRating(id, member, position ? clampPosition(position) : null, password))
      const name = getMember(member)?.name ?? member
      log([
        entry(
          current,
          'grade',
          position ? `${name}: ${formatGrade(positionToGrade(position))}` : `${name} tirou a nota`,
          member,
        ),
      ])
      if (position) scheduleNotaNotice(id, member, !current.ratings[member], getEditPassword(), () => get().games[id])
      else cancelNotaNotice(id, member)
      // Grading means having played it: onto this host's "Zerados".
      if (position) {
        const lists = listsAfterRating(current, member)
        if (lists) get().updateGame(id, { lists })
      }
    },

    removeGame(id) {
      const game = get().games[id]
      if (!game) return
      set((s) => {
        const { [id]: _removed, ...games } = s.games
        return { games }
      })
      write((password) => repository.deleteGame(id, password))
      log([entry(game, 'removed', 'Removido da biblioteca')])
    },

    async replaceAll(snapshot) {
      const { history } = appendHistory(snapshot.history, [
        entry(null, 'imported', `Backup importado (${snapshot.games.length} jogos)`),
      ])
      await repository.replaceAll({ ...snapshot, history }, getEditPassword())
      set({ games: byId(snapshot.games), history })
    },
  }
})

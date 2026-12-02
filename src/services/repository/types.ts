import type { MemberId } from '@/data/members'
import type { BoardPosition, Game, GamePatch, HistoryEntry, JournalSnapshot, VoteSummary } from '@/types'

export interface JournalData {
  games: Game[]
  history: HistoryEntry[]
}

export interface JournalChangeHandlers {
  onGame(game: Game): void
  onGameDeleted(id: string): void
  onHistory(entry: HistoryEntry): void
}

/**
 * Everything the app reads and writes. Writes carry the edit password; the
 * backend (not the browser) decides whether it is valid.
 * Implementations: local (localStorage, single user) and Supabase (public).
 */
export interface JournalRepository {
  readonly kind: 'local' | 'supabase'
  /** False in local mode: whoever owns the browser can edit. */
  readonly requiresPassword: boolean

  load(): Promise<JournalData>
  /** Live changes made by other people. Returns an unsubscribe function. */
  subscribe(handlers: JournalChangeHandlers): () => void

  verifyPassword(password: string): Promise<boolean>
  upsertGame(game: Game, password: string): Promise<void>
  patchGame(id: string, patch: GamePatch & { updatedAt?: string }, password: string): Promise<void>
  setRating(id: string, member: MemberId, position: BoardPosition | null, password: string): Promise<void>
  deleteGame(id: string, password: string): Promise<void>
  appendHistory(entries: HistoryEntry[], password: string): Promise<void>
  replaceAll(snapshot: JournalSnapshot, password: string): Promise<void>

  castVote(gameId: string, voterId: string, position: BoardPosition | null): Promise<void>
  voteSummary(gameId: string, voterId: string): Promise<VoteSummary>
}

export class RepositoryError extends Error {
  constructor(
    message: string,
    readonly code: 'invalid-password' | 'network' | 'unknown',
  ) {
    super(message)
    this.name = 'RepositoryError'
  }
}

import type { MemberId } from '@/data/members'
import type { AwardsState, AwardVotes, BoardPosition, Game, GamePatch, HistoryEntry, JournalSnapshot, VoteSummary } from '@/types'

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
 * Everything the app reads and writes. Writes carry the edit token that
 * `login` returns for the right password; the backend (not the browser)
 * decides whether it is valid.
 * Implementations: local (localStorage, single user) and Supabase (public).
 */
export interface JournalRepository {
  readonly kind: 'local' | 'supabase'
  /** False in local mode: whoever owns the browser can edit. */
  readonly requiresPassword: boolean

  load(): Promise<JournalData>
  /** Live changes made by other people. Returns an unsubscribe function. */
  subscribe(handlers: JournalChangeHandlers): () => void

  /** Opens an edit session: its token, or null for a wrong password. Throws `too-many-attempts` when locked out. */
  login(password: string): Promise<string | null>
  /** Ends an edit session (best effort). */
  logout(token: string): Promise<void>
  upsertGame(game: Game, token: string): Promise<void>
  patchGame(id: string, patch: GamePatch & { updatedAt?: string }, token: string): Promise<void>
  setRating(id: string, member: MemberId, position: BoardPosition | null, token: string): Promise<void>
  deleteGame(id: string, token: string): Promise<void>
  appendHistory(entries: HistoryEntry[], token: string): Promise<void>
  replaceAll(snapshot: JournalSnapshot, token: string): Promise<void>

  /** Public votes: one per visitor per game. Who the visitor is, is up to the repository. */
  castVote(gameId: string, position: BoardPosition | null): Promise<void>
  voteSummary(gameId: string): Promise<VoteSummary>

  /** Bolão do The Game Awards: the hosts' picks, winners and covers of one year. */
  loadAwards(year: number): Promise<AwardsState>
  setAwardPick(year: number, member: MemberId, category: string, nominee: string | null, token: string): Promise<void>
  setAwardWinner(year: number, category: string, nominee: string | null, token: string): Promise<void>
  setAwardCovers(year: number, covers: Record<string, string>, token: string): Promise<void>
  castAwardVote(year: number, category: string, nominee: string | null): Promise<void>
  awardVotes(year: number): Promise<AwardVotes>

  /** Editors wipe the public's votes: every game's chart, or one bolão year. Returns how many were removed. */
  clearPublicVotes(scope: 'navalha' | 'bolao', year: number | null, token: string): Promise<number>
}

export class RepositoryError extends Error {
  constructor(
    message: string,
    readonly code: 'invalid-session' | 'too-many-attempts' | 'network' | 'unknown',
  ) {
    super(message)
    this.name = 'RepositoryError'
  }
}

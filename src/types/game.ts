import type { MemberId } from '@/data/members'

/** Personal relationship with a game. Order matters: it drives sorting. */
export type GameStatus = 'wishlist' | 'owned' | 'playing' | 'completed' | 'abandoned' | 'platinum'

export const QUALITY_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const
export type QualityLetter = (typeof QUALITY_LETTERS)[number]

/** A "Nota Navalha": quality (A best … J worst) × interest (1 … 10 best). */
export interface Grade {
  quality: QualityLetter
  interest: number
}

/**
 * Free position on the Nota Navalha board, normalised to 0…1.
 * x grows to the right (interest), y grows downwards (quality A → J).
 * The grade is always derived from a position, never stored twice.
 */
export interface BoardPosition {
  x: number
  y: number
}

export type GameSource = 'rawg' | 'manual'

/** Public metadata that comes from a game database provider. */
export interface GameMetadata {
  source: GameSource
  sourceId?: number
  slug?: string
  title: string
  releaseDate?: string
  coverUrl?: string
  bannerUrl?: string
  platforms: string[]
  developers: string[]
  publishers: string[]
  genres: string[]
  description?: string
  screenshots: string[]
  /** Average hours to beat (RAWG playtime / HowLongToBeat, manually editable). */
  estimatedHours?: number
  website?: string
}

/** How a promise got on the list: a host recommended it, or the dice chose it. */
export type PromisePick = 'recommended' | 'dice'

export interface PromiseInfo {
  year: number
  /** Who promised to play it. */
  member?: MemberId
  pick?: PromisePick
  /** The host who recommended it (when pick is "recommended"). */
  recommendedBy?: MemberId
}

/** One Nota Navalha per host. A host without an entry has not graded the game. */
export type HostRatings = Partial<Record<MemberId, BoardPosition>>

/** Everything that belongs to the journal, not to the provider. */
export interface GameJournal {
  status: GameStatus
  favorite: boolean
  ratings: HostRatings
  hoursPlayed?: number
  /** ISO date (yyyy-mm-dd) of when the game was finished. */
  completedAt?: string
  comment?: string
  /** Long-form markdown review. */
  review?: string
  tags: string[]
  promise: PromiseInfo | null
}

export interface Game extends GameMetadata, GameJournal {
  id: string
  createdAt: string
  updatedAt: string
}

export type GameDraft = GameMetadata & Partial<GameJournal>
export type GamePatch = Partial<Omit<Game, 'id' | 'createdAt' | 'updatedAt'>>

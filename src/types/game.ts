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

/** How a promise got on the list: another host recommended it, or the host picked it themselves. */
export type PromisePick = 'recommended' | 'personal'

export interface PromiseInfo {
  year: number
  /** Who promised to play it. */
  member?: MemberId
  pick?: PromisePick
  /** The host who recommended it (when pick is "recommended"). */
  recommendedBy?: MemberId
}

/** Where a game sits on one person's shelf. */
export type Shelf = 'wishlist' | 'backlog' | 'completed'

/** One person's lists for a game: favourite (on its own) and one shelf. */
export interface MemberLists {
  favorite?: boolean
  shelf?: Shelf
}

/** Each host's lists. The same game can be André's favourite and on Jota's wishlist. */
export type HostLists = Partial<Record<MemberId, MemberLists>>

/** One Nota Navalha per host. A host without an entry has not graded the game. */
export type HostRatings = Partial<Record<MemberId, BoardPosition>>

/** Everything that belongs to the journal, not to the provider. */
export interface GameJournal {
  status: GameStatus
  /** @deprecated Shared favourite of the first version; favourites are now per host (`lists`). */
  favorite: boolean
  lists: HostLists
  ratings: HostRatings
  hoursPlayed?: number
  /** ISO date (yyyy-mm-dd) of when the game was finished. */
  completedAt?: string
  comment?: string
  /** Long-form markdown review. */
  review?: string
  /** Host who wrote the review. */
  reviewBy?: MemberId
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

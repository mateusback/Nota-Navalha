import type { Game, GameStatus } from '@/types'
import { getYear, normalizeText } from './format'
import { gradeSortValue } from './grade'
import { getGrade } from './stats'

export type LibraryView = 'all' | 'favorites' | 'playing' | 'backlog' | 'wishlist'

export type SortKey = 'recent' | 'title' | 'release' | 'grade' | 'hours'

export interface LibraryFilters {
  view: LibraryView
  query: string
  platform: string
  genre: string
  year: string
  status: GameStatus | ''
  sort: SortKey
}

export const DEFAULT_FILTERS: LibraryFilters = {
  view: 'all',
  query: '',
  platform: '',
  genre: '',
  year: '',
  status: '',
  sort: 'recent',
}

const VIEW_PREDICATES: Record<LibraryView, (g: Game) => boolean> = {
  all: () => true,
  favorites: (g) => g.favorite,
  playing: (g) => g.status === 'playing',
  backlog: (g) => g.status === 'owned',
  wishlist: (g) => g.status === 'wishlist',
}

const SORTERS: Record<SortKey, (a: Game, b: Game) => number> = {
  recent: (a, b) => b.createdAt.localeCompare(a.createdAt),
  title: (a, b) => a.title.localeCompare(b.title, 'pt-BR'),
  release: (a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''),
  grade: (a, b) => {
    const ga = getGrade(a)
    const gb = getGrade(b)
    return (gb ? gradeSortValue(gb) : -1) - (ga ? gradeSortValue(ga) : -1)
  },
  hours: (a, b) => (b.hoursPlayed ?? 0) - (a.hoursPlayed ?? 0),
}

export function matchesQuery(game: Game, query: string): boolean {
  const q = normalizeText(query)
  if (!q) return true
  const haystack = normalizeText(
    [game.title, ...game.developers, ...game.publishers, ...game.genres, ...game.tags].join(' '),
  )
  return q.split(/\s+/).every((word) => haystack.includes(word))
}

export function filterGames(games: Game[], f: LibraryFilters): Game[] {
  return games
    .filter(VIEW_PREDICATES[f.view])
    .filter((g) => !f.status || g.status === f.status)
    .filter((g) => !f.platform || g.platforms.includes(f.platform))
    .filter((g) => !f.genre || g.genres.includes(f.genre))
    .filter((g) => !f.year || String(getYear(g.releaseDate)) === f.year)
    .filter((g) => matchesQuery(g, f.query))
    .sort(SORTERS[f.sort])
}

export interface FilterOptions {
  platforms: string[]
  genres: string[]
  years: string[]
}

export function collectFilterOptions(games: Game[]): FilterOptions {
  const platforms = new Set<string>()
  const genres = new Set<string>()
  const years = new Set<string>()
  for (const g of games) {
    g.platforms.forEach((p) => platforms.add(p))
    g.genres.forEach((x) => genres.add(x))
    const year = getYear(g.releaseDate)
    if (year) years.add(String(year))
  }
  const alpha = (a: string, b: string) => a.localeCompare(b, 'pt-BR')
  return {
    platforms: [...platforms].sort(alpha),
    genres: [...genres].sort(alpha),
    years: [...years].sort((a, b) => b.localeCompare(a)),
  }
}

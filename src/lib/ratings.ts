import { MEMBERS, type MemberId } from '@/data/members'
import type { BoardPosition, Game, HostRatings } from '@/types'
import { clampPosition } from './grade'

/** Which grade a chart shows: the hosts' average or one host. */
export type RatingView = 'average' | MemberId

export function ratingEntries(ratings: HostRatings): [MemberId, BoardPosition][] {
  return MEMBERS.flatMap((m) => {
    const position = ratings[m.id]
    return position ? [[m.id, position] as [MemberId, BoardPosition]] : []
  })
}

export function averagePosition(ratings: HostRatings): BoardPosition | null {
  const positions = ratingEntries(ratings).map(([, p]) => p)
  if (!positions.length) return null
  const sum = positions.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 })
  return { x: sum.x / positions.length, y: sum.y / positions.length }
}

export function gamePosition(game: Pick<Game, 'ratings'>, view: RatingView = 'average'): BoardPosition | null {
  return view === 'average' ? averagePosition(game.ratings) : (game.ratings[view] ?? null)
}

export function isRated(game: Pick<Game, 'ratings'>): boolean {
  return ratingEntries(game.ratings).length > 0
}

export function normalizeRatings(value: unknown): HostRatings {
  if (!value || typeof value !== 'object') return {}
  const raw = value as Record<string, unknown>
  const out: HostRatings = {}
  for (const m of MEMBERS) {
    const p = raw[m.id] as Partial<BoardPosition> | undefined
    if (p && typeof p.x === 'number' && typeof p.y === 'number') out[m.id] = clampPosition({ x: p.x, y: p.y })
  }
  return out
}

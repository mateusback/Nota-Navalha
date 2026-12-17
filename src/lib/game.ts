import { MEMBERS, type MemberId } from '@/data/members'
import { STATUS_BY_ID } from '@/data/statuses'
import type { Game, GameDraft, GameStatus } from '@/types'
import { createId } from './id'
import { normalizeLists } from './lists'
import { normalizeRatings } from './ratings'

const asStrings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []

const asNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value : undefined

export function createGame(draft: GameDraft, now = new Date().toISOString()): Game {
  return normalizeGame({ ...draft, id: createId(), createdAt: now, updatedAt: now })
}

/**
 * Turns anything that looks like a game (old version, imported file) into a
 * valid `Game`. Unknown fields are dropped, missing ones get defaults.
 */
export function normalizeGame(raw: Record<string, unknown> | GameDraft): Game {
  const r = raw as Record<string, unknown>
  const now = new Date().toISOString()
  const status = (typeof r.status === 'string' && r.status in STATUS_BY_ID
    ? r.status
    : 'owned') as GameStatus
  const promise = r.promise as Game['promise'] | undefined

  return {
    id: asString(r.id) ?? createId(),
    createdAt: asString(r.createdAt) ?? now,
    updatedAt: asString(r.updatedAt) ?? now,
    source: r.source === 'rawg' ? 'rawg' : 'manual',
    sourceId: asNumber(r.sourceId),
    slug: asString(r.slug),
    title: asString(r.title) ?? 'Sem título',
    releaseDate: asString(r.releaseDate),
    coverUrl: asString(r.coverUrl),
    bannerUrl: asString(r.bannerUrl),
    platforms: asStrings(r.platforms),
    developers: asStrings(r.developers),
    publishers: asStrings(r.publishers),
    genres: asStrings(r.genres),
    description: asString(r.description),
    screenshots: asStrings(r.screenshots),
    estimatedHours: asNumber(r.estimatedHours),
    website: asString(r.website),
    status,
    favorite: r.favorite === true,
    lists: normalizeLists(r.lists),
    ratings: normalizeRatings(r.ratings),
    hoursPlayed: asNumber(r.hoursPlayed),
    completedAt: asString(r.completedAt),
    comment: asString(r.comment),
    review: asString(r.review),
    reviewBy: MEMBERS.some((m) => m.id === r.reviewBy) ? (r.reviewBy as MemberId) : undefined,
    tags: asStrings(r.tags),
    promise:
      promise && typeof promise.year === 'number'
        ? {
            year: promise.year,
            member: promise.member,
            // 'dice' was the first name of the personal pick.
            pick:
              promise.pick === 'personal' || (promise.pick as string) === 'dice'
                ? 'personal'
                : promise.pick === 'recommended'
                  ? 'recommended'
                  : undefined,
            recommendedBy: promise.pick === 'recommended' ? promise.recommendedBy : undefined,
          }
        : null,
  }
}

export function isSameGame(a: Pick<Game, 'source' | 'sourceId'>, b: GameDraft): boolean {
  return a.source === 'rawg' && b.source === 'rawg' && a.sourceId === b.sourceId
}

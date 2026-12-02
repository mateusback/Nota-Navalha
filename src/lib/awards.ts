import type { AwardsYear } from '@/data/awards'
import { MEMBERS, type MemberId } from '@/data/members'
import type { AwardChoices, AwardsState, AwardVotes } from '@/types'

export const EMPTY_AWARDS: AwardsState = { picks: {}, winners: {}, covers: {} }
export const EMPTY_AWARD_VOTES: AwardVotes = { counts: {}, mine: {} }

const isStringMap = (v: unknown): v is Record<string, string> =>
  !!v && typeof v === 'object' && Object.values(v).every((x) => typeof x === 'string')

/** Accepts anything stored; drops junk. */
export function normalizeAwards(value: unknown): AwardsState {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const picks: AwardsState['picks'] = {}
  const rawPicks = (raw.picks ?? {}) as Record<string, unknown>
  for (const m of MEMBERS) if (isStringMap(rawPicks[m.id])) picks[m.id] = rawPicks[m.id] as AwardChoices
  return {
    picks,
    winners: isStringMap(raw.winners) ? raw.winners : {},
    covers: isStringMap(raw.covers) ? raw.covers : {},
  }
}

/** Sets or clears one choice in a categoryId → nomineeId map. */
export function withChoice(choices: AwardChoices | undefined, category: string, nominee: string | null): AwardChoices {
  const next = { ...choices }
  if (nominee) next[category] = nominee
  else delete next[category]
  return next
}

/** The public's favourite in a category (ties: first listed), or null without votes. */
export function publicFavourite(votes: AwardVotes, category: string): { nominee: string; share: number } | null {
  const counts = votes.counts[category]
  if (!counts) return null
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  if (!total) return null
  const [nominee, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
  return { nominee, share: n / total }
}

export interface ScoreRow {
  id: MemberId | 'public'
  hits: number
  picked: number
}

/** Hits per host (and for the public's favourites) once winners are known. */
export function scoreboard(year: AwardsYear, state: AwardsState, votes: AwardVotes): ScoreRow[] {
  const rows: ScoreRow[] = MEMBERS.map((m) => {
    const picks = state.picks[m.id] ?? {}
    return {
      id: m.id,
      picked: year.categories.filter((c) => picks[c.id]).length,
      hits: year.categories.filter((c) => state.winners[c.id] && picks[c.id] === state.winners[c.id]).length,
    }
  })
  const fav = year.categories.map((c) => publicFavourite(votes, c.id)?.nominee)
  rows.push({
    id: 'public',
    picked: fav.filter(Boolean).length,
    hits: year.categories.filter((c, i) => state.winners[c.id] && fav[i] === state.winners[c.id]).length,
  })
  return rows.sort((a, b) => b.hits - a.hits || b.picked - a.picked)
}

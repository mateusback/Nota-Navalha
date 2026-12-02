import type { MemberId } from '@/data/members'

/** categoryId → nomineeId */
export type AwardChoices = Record<string, string>

/** Everything the hosts store for one ceremony. */
export interface AwardsState {
  picks: Partial<Record<MemberId, AwardChoices>>
  winners: AwardChoices
  /** nomineeId → cover URL, found once by an editor. */
  covers: Record<string, string>
}

/** Public votes: counts per nominee, and this browser's own votes. */
export interface AwardVotes {
  counts: Record<string, Record<string, number>>
  mine: AwardChoices
}

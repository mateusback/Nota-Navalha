/** Aggregated public votes for one game, as returned by the repository. */
export interface VoteSummary {
  total: number
  /** Votes per board cell. row 0 = A … 9 = J, col 0 = interest 1 … 9 = 10. */
  cells: { row: number; col: number; count: number }[]
  /** This browser's own vote, if any. */
  mine: { x: number; y: number } | null
}

import type { Game } from './game'
import type { HistoryEntry } from './history'

export interface JournalSnapshot {
  app: 'falha-game-journal'
  version: number
  exportedAt: string
  games: Game[]
  history: HistoryEntry[]
}

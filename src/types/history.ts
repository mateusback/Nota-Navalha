export type HistoryKind =
  | 'added'
  | 'removed'
  | 'status'
  | 'grade'
  | 'review'
  | 'favorite'
  | 'promise'
  | 'edited'
  | 'imported'

export interface HistoryEntry {
  id: string
  gameId: string | null
  gameTitle: string
  kind: HistoryKind
  message: string
  at: string
}

export type HistoryKind =
  | 'added'
  | 'removed'
  | 'status'
  | 'grade'
  | 'review'
  | 'favorite'
  | 'list'
  | 'promise'
  | 'edited'
  | 'imported'

export interface HistoryEntry {
  id: string
  gameId: string | null
  gameTitle: string
  kind: HistoryKind
  message: string
  /** Host the change is about (Nota Navalha entries). */
  memberId?: string
  at: string
}

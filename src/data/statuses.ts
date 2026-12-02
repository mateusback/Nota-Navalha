import type { GameStatus } from '@/types'

export interface StatusMeta {
  id: GameStatus
  label: string
  /** Discreet accent. Used for dots and thin borders only, never fills. */
  color: string
  description: string
}

export const STATUSES: readonly StatusMeta[] = [
  { id: 'wishlist', label: 'Desejo', color: '#8E9DB4', description: 'Na wishlist' },
  { id: 'owned', label: 'Já tenho', color: '#B5A684', description: 'No backlog' },
  { id: 'playing', label: 'Comecei', color: '#C9A35A', description: 'Jogando agora' },
  { id: 'completed', label: 'Zerei', color: '#7DB497', description: 'Finalizado' },
  { id: 'abandoned', label: 'Abandonei', color: '#B07C7A', description: 'Ficou pelo caminho' },
  { id: 'platinum', label: 'Platina', color: '#CBD5DD', description: '100% concluído' },
]

export const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s])) as Record<
  GameStatus,
  StatusMeta
>

export const FINISHED_STATUSES: readonly GameStatus[] = ['completed', 'platinum']

export function isFinished(status: GameStatus): boolean {
  return FINISHED_STATUSES.includes(status)
}

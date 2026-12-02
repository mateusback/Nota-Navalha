import { useMemo } from 'react'
import { useJournalStore } from '@/store/useJournalStore'
import type { Game } from '@/types'

/** All games as a stable array (recomputed only when the collection changes). */
export function useGames(): Game[] {
  const byId = useJournalStore((s) => s.games)
  return useMemo(() => Object.values(byId), [byId])
}

export function useGame(id: string | null | undefined): Game | undefined {
  return useJournalStore((s) => (id ? s.games[id] : undefined))
}

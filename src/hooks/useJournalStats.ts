import { useMemo } from 'react'
import { journalStats } from '@/lib/stats'
import { useGames } from './useGames'

export function useJournalStats(year = new Date().getFullYear()) {
  const games = useGames()
  return useMemo(() => journalStats(games, year), [games, year])
}

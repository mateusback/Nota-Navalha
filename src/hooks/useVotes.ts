import { useCallback, useEffect, useMemo, useState } from 'react'
import { BOARD_SIZE } from '@/data/board'
import { createId } from '@/lib/id'
import { repository } from '@/services/repository'
import { storage, STORAGE_KEYS } from '@/services/storage'
import { useUiStore } from '@/store/useUiStore'
import type { BoardPosition, VoteSummary } from '@/types'

const EMPTY: VoteSummary = { total: 0, cells: [], mine: null }
const REFRESH_MS = 30_000

/** Anonymous, stable id for this browser: one vote per browser per game. */
export async function getVoterId(): Promise<string> {
  const saved = await storage.getItem(STORAGE_KEYS.voter)
  if (saved) return saved
  const id = createId()
  await storage.setItem(STORAGE_KEYS.voter, id)
  return id
}

export interface TopCell {
  row: number
  col: number
  count: number
  share: number
}

/** Public votes for one game: summary, the most voted cell, and casting a vote. */
export function useVotes(gameId: string | undefined) {
  const [summary, setSummary] = useState<VoteSummary>(EMPTY)
  const [voterId, setVoterId] = useState<string | null>(null)
  const toast = useUiStore((s) => s.toast)

  useEffect(() => {
    void getVoterId().then(setVoterId)
  }, [])

  const refresh = useCallback(async () => {
    if (!gameId || !voterId) return
    try {
      setSummary(await repository.voteSummary(gameId, voterId))
    } catch {
      // Votes are a nice-to-have: keep the last known summary.
    }
  }, [gameId, voterId])

  useEffect(() => {
    setSummary(EMPTY)
    void refresh()
    const timer = window.setInterval(() => void refresh(), REFRESH_MS)
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh])

  const vote = useCallback(
    async (position: BoardPosition | null) => {
      if (!gameId || !voterId) return
      setSummary((s) => ({ ...s, mine: position })) // optimistic
      try {
        await repository.castVote(gameId, voterId, position)
        toast(position ? 'Voto registrado' : 'Voto removido', { tone: 'success' })
      } catch (error) {
        toast(`Não foi possível votar: ${(error as Error).message}`, { tone: 'error' })
      }
      await refresh()
    },
    [gameId, refresh, toast, voterId],
  )

  const top = useMemo<TopCell | null>(() => {
    if (!summary.total) return null
    const best = summary.cells.reduce((a, b) => (b.count > a.count ? b : a))
    return { ...best, share: best.count / summary.total }
  }, [summary])

  return { summary, top, vote }
}

/** Centre of a board cell, as a 0…1 position. */
export function cellCenter(row: number, col: number): BoardPosition {
  return { x: (col + 0.5) / BOARD_SIZE, y: (row + 0.5) / BOARD_SIZE }
}

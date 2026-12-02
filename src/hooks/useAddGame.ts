import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
import type { GameSearchResult } from '@/services/games'
import { useJournalStore } from '@/store/useJournalStore'
import { useUiStore, type AddGameDefaults } from '@/store/useUiStore'
import type { Game, GameDraft } from '@/types'
import { useGameProvider } from './useGameProvider'

/** Fetches full metadata for a search hit and stores it, no form required. */
export function useAddGame(defaults: AddGameDefaults) {
  const provider = useGameProvider()
  const addGame = useJournalStore((s) => s.addGame)
  const toast = useUiStore((s) => s.toast)
  const navigate = useNavigate()
  const [loadingId, setLoadingId] = useState<number | null>(null)

  const finish = useCallback(
    (draft: GameDraft): Game => {
      const { game, created } = addGame({ ...defaults, ...draft })
      toast(created ? `${game.title} adicionado` : `${game.title} já está na biblioteca`, {
        tone: created ? 'success' : 'neutral',
        action: { label: 'Abrir', onClick: () => navigate(`/jogo/${game.id}`) },
      })
      return game
    },
    [addGame, defaults, navigate, toast],
  )

  const addFromSearch = useCallback(
    async (result: GameSearchResult): Promise<Game | null> => {
      if (!provider) return null
      setLoadingId(result.sourceId)
      try {
        return finish(await provider.getDetails(result.sourceId))
      } catch (error) {
        // Keep the user moving: store what the search already gave us.
        toast(`Detalhes indisponíveis (${(error as Error).message}). Salvo com dados básicos.`, { tone: 'error' })
        return finish({
          source: 'rawg',
          sourceId: result.sourceId,
          title: result.title,
          releaseDate: result.year ? `${result.year}-01-01` : undefined,
          coverUrl: result.coverUrl,
          platforms: [],
          developers: [],
          publishers: [],
          genres: [],
          screenshots: [],
        })
      } finally {
        setLoadingId(null)
      }
    },
    [finish, provider, toast],
  )

  const addManual = useCallback(
    (title: string) =>
      finish({ source: 'manual', title: title.trim(), platforms: [], developers: [], publishers: [], genres: [], screenshots: [] }),
    [finish],
  )

  return { addFromSearch, addManual, loadingId }
}

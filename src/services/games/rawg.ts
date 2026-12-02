import { getYear } from '@/lib/format'
import type { GameMetadata } from '@/types'
import { ProviderError, type GameProvider, type GameSearchResult } from './types'

const BASE_URL = 'https://api.rawg.io/api'

interface Named {
  name: string
}

interface RawgGameSummary {
  id: number
  slug: string
  name: string
  released: string | null
  background_image: string | null
}

interface RawgGameDetails extends RawgGameSummary {
  description_raw?: string
  background_image_additional?: string | null
  platforms?: { platform: Named }[] | null
  developers?: Named[]
  publishers?: Named[]
  genres?: Named[]
  playtime?: number
  website?: string
}

interface RawgList<T> {
  results: T[]
}

const names = (items: Named[] | undefined | null) => (items ?? []).map((i) => i.name)

export function createRawgProvider(apiKey: string): GameProvider {
  async function request<T>(path: string, params: Record<string, string>, signal?: AbortSignal) {
    const url = new URL(BASE_URL + path)
    url.search = new URLSearchParams({ ...params, key: apiKey }).toString()
    let response: Response
    try {
      response = await fetch(url, { signal })
    } catch (error) {
      if ((error as Error).name === 'AbortError') throw error
      throw new ProviderError('Sem conexão com a RAWG.', 'network')
    }
    if (response.status === 401 || response.status === 403) {
      throw new ProviderError('Chave da RAWG inválida.', 'unauthorized')
    }
    if (!response.ok) throw new ProviderError(`RAWG respondeu ${response.status}.`, 'unknown')
    return (await response.json()) as T
  }

  return {
    name: 'RAWG',

    async search(query, signal) {
      const data = await request<RawgList<RawgGameSummary>>(
        '/games',
        { search: query, page_size: '12', search_precise: 'true' },
        signal,
      )
      return data.results.map(
        (g): GameSearchResult => ({
          sourceId: g.id,
          title: g.name,
          year: getYear(g.released ?? undefined),
          coverUrl: g.background_image ?? undefined,
        }),
      )
    },

    async getDetails(sourceId, signal) {
      const [game, shots] = await Promise.all([
        request<RawgGameDetails>(`/games/${sourceId}`, {}, signal),
        request<RawgList<{ image: string }>>(`/games/${sourceId}/screenshots`, {}, signal).catch(
          () => ({ results: [] }),
        ),
      ])
      return {
        source: 'rawg',
        sourceId: game.id,
        slug: game.slug,
        title: game.name,
        releaseDate: game.released ?? undefined,
        coverUrl: game.background_image ?? undefined,
        bannerUrl: game.background_image_additional ?? game.background_image ?? undefined,
        platforms: (game.platforms ?? []).map((p) => p.platform.name),
        developers: names(game.developers),
        publishers: names(game.publishers),
        genres: names(game.genres),
        description: game.description_raw?.trim() || undefined,
        screenshots: shots.results.map((s) => s.image).slice(0, 12),
        estimatedHours: game.playtime || undefined,
        website: game.website || undefined,
      } satisfies GameMetadata
    },
  }
}

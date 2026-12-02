import type { GameMetadata } from '@/types'

export interface GameSearchResult {
  sourceId: number
  title: string
  year?: number
  coverUrl?: string
}

/** Any game database (RAWG today, IGDB through a proxy tomorrow). */
export interface GameProvider {
  readonly name: string
  search(query: string, signal?: AbortSignal): Promise<GameSearchResult[]>
  getDetails(sourceId: number, signal?: AbortSignal): Promise<GameMetadata>
}

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly code: 'missing-key' | 'unauthorized' | 'network' | 'unknown',
  ) {
    super(message)
    this.name = 'ProviderError'
  }
}

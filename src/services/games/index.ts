import { createRawgProvider } from './rawg'
import { ProviderError, type GameProvider } from './types'

export type { GameProvider, GameSearchResult } from './types'
export { ProviderError } from './types'

/** Key typed by the user in Ajustes wins over the one baked in at build time. */
export function resolveApiKey(userKey: string | undefined): string {
  return (userKey?.trim() || import.meta.env.VITE_RAWG_API_KEY || '').trim()
}

export function getGameProvider(apiKey: string): GameProvider {
  if (!apiKey) throw new ProviderError('Configure uma chave da RAWG em Ajustes.', 'missing-key')
  return createRawgProvider(apiKey)
}

export function howLongToBeatUrl(title: string): string {
  return `https://howlongtobeat.com/?q=${encodeURIComponent(title)}`
}

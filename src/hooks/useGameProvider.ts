import { useMemo } from 'react'
import { getGameProvider, resolveApiKey, type GameProvider } from '@/services/games'
import { useSettingsStore } from '@/store/useSettingsStore'

/** The configured provider, or `null` while no API key is available. */
export function useGameProvider(): GameProvider | null {
  const userKey = useSettingsStore((s) => s.rawgApiKey)
  return useMemo(() => {
    const key = resolveApiKey(userKey)
    return key ? getGameProvider(key) : null
  }, [userKey])
}

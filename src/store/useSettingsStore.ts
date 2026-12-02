import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { storage, STORAGE_KEYS } from '@/services/storage'

interface SettingsState {
  rawgApiKey: string
  boardZoom: number
  setRawgApiKey(key: string): void
  setBoardZoom(zoom: number): void
}

export const BOARD_ZOOM = { min: 1, max: 2.5, step: 0.25 } as const

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      rawgApiKey: '',
      boardZoom: 1,
      setRawgApiKey: (rawgApiKey) => set({ rawgApiKey: rawgApiKey.trim() }),
      setBoardZoom: (zoom) =>
        set({ boardZoom: Math.min(BOARD_ZOOM.max, Math.max(BOARD_ZOOM.min, Math.round(zoom * 100) / 100)) }),
    }),
    { name: STORAGE_KEYS.settings, version: 1, storage: createJSONStorage(() => storage) },
  ),
)

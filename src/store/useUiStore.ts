import { create } from 'zustand'
import { createId } from '@/lib/id'
import type { GameDraft } from '@/types'

export type AddGameDefaults = Partial<Pick<GameDraft, 'status' | 'promise' | 'lists'>> & {
  /** Added from the Nota Navalha: open its chart right away. */
  navalha?: boolean
}

export interface Toast {
  id: string
  message: string
  tone: 'neutral' | 'success' | 'error'
  action?: { label: string; onClick: () => void }
}

/** Ephemeral UI state shared by distant components (dialogs, toasts). Never persisted. */
interface UiState {
  commandOpen: boolean
  shortcutsOpen: boolean
  addGame: { open: boolean; defaults: AddGameDefaults }
  editModeOpen: boolean
  shareGameId: string | null
  toasts: Toast[]

  setCommandOpen(open: boolean): void
  setShortcutsOpen(open: boolean): void
  openAddGame(defaults?: AddGameDefaults): void
  closeAddGame(): void
  setEditModeOpen(open: boolean): void
  openShare(id: string | null): void
  toast(message: string, options?: Partial<Omit<Toast, 'id' | 'message'>>): void
  dismissToast(id: string): void
}

const TOAST_MS = 4200

export const useUiStore = create<UiState>()((set, get) => ({
  commandOpen: false,
  shortcutsOpen: false,
  addGame: { open: false, defaults: {} },
  editModeOpen: false,
  shareGameId: null,
  toasts: [],

  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  openAddGame: (defaults = {}) => set({ addGame: { open: true, defaults }, commandOpen: false }),
  closeAddGame: () => set((s) => ({ addGame: { ...s.addGame, open: false } })),
  setEditModeOpen: (editModeOpen) => set({ editModeOpen }),
  openShare: (shareGameId) => set({ shareGameId }),

  toast(message, options) {
    const toast: Toast = { id: createId(), message, tone: 'neutral', ...options }
    set((s) => ({ toasts: [...s.toasts.slice(-2), toast] }))
    window.setTimeout(() => get().dismissToast(toast.id), TOAST_MS)
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

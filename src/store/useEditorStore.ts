import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { repository } from '@/services/repository'
import { storage, STORAGE_KEYS } from '@/services/storage'

interface EditorState {
  /** Edit session token, kept on this device after a successful unlock. The password itself is never kept. */
  token: string
  /** False for a wrong password; throws when there were too many attempts. */
  unlock(password: string): Promise<boolean>
  lock(): void
}

/**
 * "Modo edição" without accounts: the hosts share one password, checked by
 * the backend, which opens a session for this browser. Visitors browse and
 * vote; only editors change the journal.
 */
export const useEditorStore = create<EditorState>()(
  persist(
    (set, get) => ({
      token: '',
      async unlock(password) {
        const token = await repository.login(password)
        if (token) set({ token })
        return token !== null
      },
      lock() {
        const { token } = get()
        set({ token: '' })
        if (token) void repository.logout(token).catch(() => undefined)
      },
    }),
    {
      name: STORAGE_KEYS.editor,
      version: 2,
      storage: createJSONStorage(() => storage),
      partialize: (s) => ({ token: s.token }),
      // v1 kept the password itself: trade it for a session once, then forget it.
      migrate: async (persisted, version) => {
        if (version < 2) {
          const password = (persisted as { password?: string } | null)?.password ?? ''
          const token = password ? await repository.login(password).catch(() => null) : null
          return { token: token ?? '' } as EditorState
        }
        return persisted as EditorState
      },
    },
  ),
)

/** Whether the current visitor may change the journal. */
export function useCanEdit(): boolean {
  const token = useEditorStore((s) => s.token)
  return !repository.requiresPassword || token !== ''
}

export function getEditToken(): string {
  return useEditorStore.getState().token
}

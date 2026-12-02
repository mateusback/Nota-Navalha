import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { repository } from '@/services/repository'
import { storage, STORAGE_KEYS } from '@/services/storage'

interface EditorState {
  /** Edit password, kept on this device after a successful unlock. */
  password: string
  unlock(password: string): Promise<boolean>
  lock(): void
}

/**
 * "Modo edição" without accounts: the hosts share one password, verified by
 * the backend. Visitors browse and vote; only editors change the journal.
 */
export const useEditorStore = create<EditorState>()(
  persist(
    (set) => ({
      password: '',
      async unlock(password) {
        const ok = await repository.verifyPassword(password)
        if (ok) set({ password })
        return ok
      },
      lock: () => set({ password: '' }),
    }),
    { name: STORAGE_KEYS.editor, version: 1, storage: createJSONStorage(() => storage) },
  ),
)

/** Whether the current visitor may change the journal. */
export function useCanEdit(): boolean {
  const password = useEditorStore((s) => s.password)
  return !repository.requiresPassword || password !== ''
}

export function getEditPassword(): string {
  return useEditorStore.getState().password
}

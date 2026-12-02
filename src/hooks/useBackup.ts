import { useCallback } from 'react'
import { createSnapshot, downloadSnapshot, readSnapshot } from '@/services/backup'
import { useJournalStore } from '@/store/useJournalStore'
import { useUiStore } from '@/store/useUiStore'

export function useBackup() {
  const replaceAll = useJournalStore((s) => s.replaceAll)
  const toast = useUiStore((s) => s.toast)

  const exportJson = useCallback(() => {
    const { games, history } = useJournalStore.getState()
    downloadSnapshot(createSnapshot(Object.values(games), history))
    toast('Backup exportado', { tone: 'success' })
  }, [toast])

  const importJson = useCallback(
    async (file: File) => {
      try {
        const snapshot = await readSnapshot(file)
        const ok = window.confirm(
          `Importar ${snapshot.games.length} jogos? Isso substitui todos os dados atuais deste navegador.`,
        )
        if (!ok) return
        replaceAll(snapshot)
        toast(`${snapshot.games.length} jogos importados`, { tone: 'success' })
      } catch (error) {
        toast((error as Error).message, { tone: 'error' })
      }
    },
    [replaceAll, toast],
  )

  return { exportJson, importJson }
}

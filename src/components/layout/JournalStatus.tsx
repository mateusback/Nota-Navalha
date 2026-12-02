import type { ReactNode } from 'react'
import { Button, EmptyState, Spinner } from '@/components/ui'
import { useJournalStore } from '@/store/useJournalStore'

/** Shows loading / error states while the shared journal is fetched. */
export function JournalStatus({ children }: { children: ReactNode }) {
  const status = useJournalStore((s) => s.status)
  const error = useJournalStore((s) => s.error)
  const reload = useJournalStore((s) => s.reload)

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="size-6" label="Carregando o diário" />
      </div>
    )
  }
  if (status === 'error') {
    return (
      <EmptyState
        className="mt-20"
        title="Não foi possível carregar"
        description={error}
        action={<Button onClick={() => void reload()}>Tentar de novo</Button>}
      />
    )
  }
  return <>{children}</>
}

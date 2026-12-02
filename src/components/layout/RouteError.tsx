import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router'
import { Button, EmptyState } from '@/components/ui'
import { reloadOnceForNewVersion } from '@/lib/reload'

const isChunkError = (error: unknown) =>
  error instanceof Error && /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(error.message)

/** Shown when a page fails to load. A stale tab after a new deploy just reloads. */
export function RouteError() {
  const error = useRouteError()
  const stale = isChunkError(error)

  useEffect(() => {
    if (stale) reloadOnceForNewVersion()
  }, [stale])

  return (
    <EmptyState
      className="mt-20"
      title={stale ? 'O site foi atualizado' : 'Algo deu errado nesta página'}
      description={stale ? 'Carregando a versão nova…' : 'Tente recarregar. Se continuar, volte para o início.'}
      action={
        <div className="flex gap-2">
          <Button onClick={() => window.location.reload()}>Recarregar</Button>
          <Link to="/" className="inline-flex h-10 items-center px-4 text-sm text-ink-300 hover:text-ink-100">
            Início
          </Link>
        </div>
      }
    />
  )
}

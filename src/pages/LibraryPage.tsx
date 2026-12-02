import { Plus } from 'lucide-react'
import { useDeferredValue, useMemo } from 'react'
import { GameCard } from '@/components/game/GameCard'
import { PageHeader } from '@/components/layout/PageHeader'
import { LibraryFilters } from '@/components/library/LibraryFilters'
import { EditOnly } from '@/components/layout/EditOnly'
import { Button, EmptyState } from '@/components/ui'
import { useGames } from '@/hooks/useGames'
import { useLibraryFilters } from '@/hooks/useLibraryFilters'
import { collectFilterOptions, filterGames } from '@/lib/filters'
import { useUiStore } from '@/store/useUiStore'

export function LibraryPage() {
  const games = useGames()
  const openAddGame = useUiStore((s) => s.openAddGame)
  const { filters, setFilter, reset, active } = useLibraryFilters()
  const deferred = useDeferredValue(filters)

  const options = useMemo(() => collectFilterOptions(games), [games])
  const visible = useMemo(() => filterGames(games, deferred), [games, deferred])

  return (
    <>
      <PageHeader
        eyebrow={`${games.length} ${games.length === 1 ? 'jogo' : 'jogos'}`}
        title="Biblioteca"
        actions={
          <EditOnly>
            <Button variant="primary" icon={<Plus />} onClick={() => openAddGame()}>Adicionar</Button>
          </EditOnly>
        }
      />

      <LibraryFilters filters={filters} options={options} active={active} onChange={setFilter} onReset={reset} />

      <p className="mt-8 mb-5 text-[13px] text-ink-500" aria-live="polite">
        {visible.length} {visible.length === 1 ? 'resultado' : 'resultados'}
      </p>

      {visible.length ? (
        <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((g, i) => <GameCard key={g.id} game={g} index={i} />)}
        </div>
      ) : (
        <EmptyState
          title={games.length ? 'Nada com esses filtros' : 'Biblioteca vazia'}
          description={games.length ? 'Tente afrouxar a busca.' : 'Os jogos aparecem aqui assim que forem adicionados.'}
          action={
            games.length ? (
              <Button onClick={reset}>Limpar filtros</Button>
            ) : (
              <EditOnly>
                <Button variant="primary" icon={<Plus />} onClick={() => openAddGame()}>Adicionar jogo</Button>
              </EditOnly>
            )
          }
        />
      )}
    </>
  )
}

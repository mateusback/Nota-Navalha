import { Plus } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { EditOnly } from '@/components/layout/EditOnly'
import { GameNavalha } from '@/components/navalha/GameNavalha'
import { GameSwitcher } from '@/components/navalha/GameSwitcher'
import { NavalhaHeader } from '@/components/navalha/NavalhaHeader'
import { EmptyState, IconButton } from '@/components/ui'
import { useGame, useGames } from '@/hooks/useGames'
import { useUiStore } from '@/store/useUiStore'

/** One game's Nota Navalha, laid out like the Falha posts. */
export function NavalhaGamePage() {
  const { id } = useParams()
  const game = useGame(id)
  const games = useGames()
  const openAddGame = useUiStore((s) => s.openAddGame)

  if (!game) {
    return (
      <EmptyState
        className="mt-20"
        title="Jogo não encontrado"
        action={<Link to="/nota-navalha/geral" className="text-sm text-ink-200 underline underline-offset-4">Ver todos os jogos</Link>}
      />
    )
  }

  return (
    <>
      <NavalhaHeader
        mode="game"
        gameId={game.id}
        title={game.title}
        actions={
          <EditOnly>
            <IconButton label="Adicionar jogo" icon={<Plus />} variant="solid" size="sm" onClick={() => openAddGame({ status: 'completed' })} />
          </EditOnly>
        }
      />
      <div className="mb-8">
        <GameSwitcher games={games} activeId={game.id} />
      </div>
      <GameNavalha key={game.id} game={game} />
    </>
  )
}

import { NavalhaHeader } from '@/components/navalha/NavalhaHeader'
import { OverviewBoard } from '@/components/navalha/OverviewBoard'
import { EmptyState } from '@/components/ui'
import { useGames } from '@/hooks/useGames'
import { isRated } from '@/lib/ratings'

/** Every game at once, on the average of the hosts (or one host's grades). */
export function NavalhaOverviewPage() {
  const games = useGames()
  return (
    <>
      <NavalhaHeader mode="overview" title="Visão geral" />
      {games.some(isRated) ? (
        <OverviewBoard games={games} />
      ) : (
        <EmptyState title="Nenhum jogo com nota ainda" description="Os jogos aparecem aqui assim que alguém der a nota." />
      )}
    </>
  )
}

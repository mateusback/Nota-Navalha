import { NavalhaHeader } from '@/components/navalha/NavalhaHeader'
import { OverviewBoard } from '@/components/navalha/OverviewBoard'
import { EmptyState } from '@/components/ui'
import { useGames } from '@/hooks/useGames'

/** Every game at once, on the average of the hosts (or one host's grades). */
export function NavalhaOverviewPage() {
  const games = useGames()
  return (
    <>
      <NavalhaHeader mode="overview" title="Visão geral" />
      {games.length ? (
        <OverviewBoard games={games} />
      ) : (
        <EmptyState title="Nenhum jogo ainda" description="Os jogos aparecem aqui assim que forem adicionados." />
      )}
    </>
  )
}

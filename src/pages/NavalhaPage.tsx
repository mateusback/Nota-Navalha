import { Plus } from 'lucide-react'
import { useMemo } from 'react'
import { Navigate } from 'react-router'
import { EditOnly } from '@/components/layout/EditOnly'
import { GameNavalha } from '@/components/navalha/GameNavalha'
import { NavalhaHeader } from '@/components/navalha/NavalhaHeader'
import { Button } from '@/components/ui'
import { useGames } from '@/hooks/useGames'
import { useUiStore } from '@/store/useUiStore'

/** /nota-navalha opens the chart of the most recently touched game, with the hosts ready to drag. */
export function NavalhaPage() {
  const games = useGames()
  const openAddGame = useUiStore((s) => s.openAddGame)
  const latest = useMemo(() => [...games].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0], [games])

  if (latest) return <Navigate to={`/nota-navalha/${latest.id}`} replace />

  return (
    <>
      <NavalhaHeader
        mode="game"
        title="Nota Navalha"
        actions={
          <EditOnly>
            <Button variant="primary" icon={<Plus />} onClick={() => openAddGame({ status: 'completed' })}>
              Adicionar jogo
            </Button>
          </EditOnly>
        }
      />
      <GameNavalha />
    </>
  )
}

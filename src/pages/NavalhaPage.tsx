import { Plus } from 'lucide-react'
import { useMemo } from 'react'
import { EditOnly } from '@/components/layout/EditOnly'
import { GameNavalha } from '@/components/navalha/GameNavalha'
import { GamePicker } from '@/components/navalha/GamePicker'
import { NavalhaHeader } from '@/components/navalha/NavalhaHeader'
import { Button } from '@/components/ui'
import { useGames } from '@/hooks/useGames'
import { isRated } from '@/lib/ratings'
import { useUiStore } from '@/store/useUiStore'

/** /nota-navalha: pick a game first, then its chart opens. With nothing graded yet, the empty board. */
export function NavalhaPage() {
  const games = useGames()
  const openAddGame = useUiStore((s) => s.openAddGame)
  // Only games the hosts graded: promises and library-only games stay out of the Nota Navalha.
  const rated = useMemo(() => games.filter(isRated), [games])

  return (
    <>
      <NavalhaHeader
        mode="game"
        title="Nota Navalha"
        actions={
          <EditOnly>
            <Button variant="primary" icon={<Plus />} onClick={() => openAddGame({ status: 'completed', navalha: true })}>
              Adicionar jogo
            </Button>
          </EditOnly>
        }
      />
      {rated.length ? <GamePicker games={rated} /> : <GameNavalha />}
    </>
  )
}

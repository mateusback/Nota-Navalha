import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { NavalhaBoard } from '@/components/navalha/NavalhaBoard'
import { Button, Segmented } from '@/components/ui'
import { useGames } from '@/hooks/useGames'
import { useUiStore } from '@/store/useUiStore'
import type { GameStatus } from '@/types'

type TrayFilter = 'played' | 'all'

/** Statuses that make sense to grade: you have actually played the game. */
const PLAYED: readonly GameStatus[] = ['playing', 'completed', 'abandoned', 'platinum']

export function NavalhaPage() {
  const games = useGames()
  const openAddGame = useUiStore((s) => s.openAddGame)
  const [trayFilter, setTrayFilter] = useState<TrayFilter>('played')

  const unplaced = useMemo(
    () =>
      games
        .filter((g) => !g.position && (trayFilter === 'all' || PLAYED.includes(g.status)))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [games, trayFilter],
  )

  return (
    <>
      <PageHeader
        eyebrow="Qualidade × Interesse"
        title="Nota Navalha"
        description="Quão bom é, de A a J. Quão interessante é, de 1 a 10. Arraste cada jogo para o seu lugar; a posição vira a nota e é salva na hora."
        actions={
          <>
            <Segmented
              label="Jogos sem nota"
              value={trayFilter}
              onChange={setTrayFilter}
              options={[
                { value: 'played', label: 'Jogados' },
                { value: 'all', label: 'Todos' },
              ]}
            />
            <Button variant="primary" icon={<Plus />} onClick={() => openAddGame({ status: 'completed' })}>
              Adicionar
            </Button>
          </>
        }
      />
      <NavalhaBoard games={games} unplaced={unplaced} />
    </>
  )
}

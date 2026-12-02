import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { OverviewBoard } from '@/components/navalha/OverviewBoard'
import { Button, EmptyState } from '@/components/ui'
import { useGames } from '@/hooks/useGames'
import { useCanEdit } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'

export function NavalhaPage() {
  const games = useGames()
  const canEdit = useCanEdit()
  const openAddGame = useUiStore((s) => s.openAddGame)
  const add = canEdit && (
    <Button variant="primary" icon={<Plus />} onClick={() => openAddGame({ status: 'completed' })}>
      Adicionar
    </Button>
  )

  return (
    <>
      <PageHeader
        eyebrow="Qualidade × Interesse"
        title="Nota Navalha"
        description="Quão bom é, de A a J. Quão interessante é, de 1 a 10. Cada jogo aparece na média dos apresentadores; abra um jogo para ver a nota de cada um e deixar o seu voto."
        actions={add}
      />
      {games.length ? (
        <OverviewBoard games={games} />
      ) : (
        <EmptyState title="Nenhum jogo ainda" description="Os jogos aparecem aqui assim que forem adicionados." action={add} />
      )}
    </>
  )
}

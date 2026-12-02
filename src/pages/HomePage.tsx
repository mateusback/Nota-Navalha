import { ArrowRight, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { GameCard } from '@/components/game/GameCard'
import { HistoryList } from '@/components/history/HistoryList'
import { EditOnly } from '@/components/layout/EditOnly'
import { PageHeader } from '@/components/layout/PageHeader'
import { StatsGrid } from '@/components/stats/StatsGrid'
import { Button, EmptyState } from '@/components/ui'
import { useGames } from '@/hooks/useGames'
import { toRoman } from '@/lib/format'
import { useJournalStore } from '@/store/useJournalStore'
import { useUiStore } from '@/store/useUiStore'

function Section({ title, link, children }: { title: string; link?: { to: string; label: string }; children: React.ReactNode }) {
  return (
    <section className="mt-20">
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-white/[0.06] pb-4">
        <h2 className="text-3xl">{title}</h2>
        {link && (
          <Link to={link.to} className="group inline-flex items-center gap-1.5 text-[13px] text-ink-400 hover:text-ink-100">
            {link.label}
            <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

export function HomePage() {
  const games = useGames()
  const history = useJournalStore((s) => s.history)
  const openAddGame = useUiStore((s) => s.openAddGame)

  const playing = useMemo(() => games.filter((g) => g.status === 'playing').slice(0, 3), [games])
  const recent = useMemo(
    () => [...games].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6),
    [games],
  )

  return (
    <>
      <PageHeader
        eyebrow="Falha · Game Journal"
        title={
          <>
            Diário de <em className="font-normal">jogos</em>
          </>
        }
        suffix={toRoman(new Date().getFullYear())}
        description="O que jogamos, o que prometemos jogar e onde cada jogo cai na Nota Navalha."
        actions={
          <EditOnly>
            <Button variant="primary" icon={<Plus />} onClick={() => openAddGame()}>
              Adicionar jogo
            </Button>
          </EditOnly>
        }
      />

      <StatsGrid />

      {!games.length ? (
        <EmptyState
          className="mt-16"
          title="A estante está vazia"
          description="Os jogos aparecem aqui assim que forem adicionados."
          action={
            <EditOnly>
              <Button variant="primary" icon={<Plus />} onClick={() => openAddGame()}>Adicionar jogo</Button>
            </EditOnly>
          }
        />
      ) : (
        <>
          {playing.length > 0 && (
            <Section title="Jogando agora" link={{ to: '/biblioteca?view=playing', label: 'Ver todos' }}>
              <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {playing.map((g, i) => <GameCard key={g.id} game={g} index={i} />)}
              </div>
            </Section>
          )}

          <div className="grid gap-x-16 lg:grid-cols-[1fr_320px]">
            <Section title="Mexidos recentemente" link={{ to: '/biblioteca', label: 'Biblioteca' }}>
              <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
                {recent.map((g, i) => <GameCard key={g.id} game={g} index={i} />)}
              </div>
            </Section>
            <Section title="Atividade">
              <HistoryList entries={history.slice(0, 8)} />
            </Section>
          </div>
        </>
      )}
    </>
  )
}

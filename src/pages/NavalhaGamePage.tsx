import { ArrowLeft, ArrowUpRight, ImageDown } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { GradeMark } from '@/components/game/GradeMark'
import { GameNavalha } from '@/components/navalha/GameNavalha'
import { HostAvatar } from '@/components/navalha/HostAvatar'
import { Button, Cover, EmptyState, Select } from '@/components/ui'
import { MEMBERS } from '@/data/members'
import { useGame, useGames } from '@/hooks/useGames'
import { getYear } from '@/lib/format'
import { getGrade } from '@/lib/stats'
import { useUiStore } from '@/store/useUiStore'

/** One game's Nota Navalha, laid out like the Falha posts: chart on top, banner below. */
export function NavalhaGamePage() {
  const { id } = useParams()
  const game = useGame(id)
  const games = useGames()
  const navigate = useNavigate()
  const openShare = useUiStore((s) => s.openShare)
  const sorted = useMemo(() => [...games].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')), [games])

  if (!game) {
    return (
      <EmptyState
        className="mt-20"
        title="Jogo não encontrado"
        action={<Link to="/nota-navalha" className="text-sm text-ink-200 underline underline-offset-4">Ver todos os jogos</Link>}
      />
    )
  }

  return (
    <>
      <header className="flex flex-col gap-6 pt-10 pb-8 sm:pt-14 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <Link to="/nota-navalha" className="mb-5 inline-flex items-center gap-1.5 text-[13px] text-ink-400 hover:text-ink-100">
            <ArrowLeft className="size-3.5" aria-hidden /> Todos os jogos
          </Link>
          <p className="eyebrow mb-3">Nota Navalha</p>
          <h1 className="truncate text-5xl leading-[0.95] sm:text-6xl">{game.title}</h1>
        </div>
        <Select
          aria-label="Escolher jogo"
          value={game.id}
          onChange={(e) => navigate(`/nota-navalha/${e.target.value}`)}
          className="w-full md:w-72"
        >
          {sorted.map((g) => (
            <option key={g.id} value={g.id}>{g.title}</option>
          ))}
        </Select>
      </header>

      <GameNavalha key={game.id} game={game} />

      {/* Banner + grades, the bottom half of the Falha post */}
      <section aria-label="Resumo" className="mt-12 grid items-center gap-8 md:grid-cols-[minmax(0,1.1fr)_1fr]">
        <Link
          to={`/jogo/${game.id}`}
          className="group block overflow-hidden rounded-[var(--radius-card)] border border-white/15 shadow-[var(--shadow-lift)]"
        >
          <Cover
            src={game.bannerUrl ?? game.coverUrl}
            title={game.title}
            width={1280}
            className="aspect-[16/9] [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.03]"
          />
        </Link>
        <div>
          <p className="eyebrow">Média dos apresentadores</p>
          <GradeMark grade={getGrade(game)} size="xl" className="mt-3 block" />
          <ul className="mt-6 flex flex-wrap gap-5">
            {MEMBERS.map((m) => (
              <li key={m.id} className="flex items-center gap-2.5">
                <HostAvatar member={m} size={34} muted={!game.ratings[m.id]} />
                <span className="text-sm leading-tight">
                  <span className="block text-ink-300">{m.name}</span>
                  <GradeMark grade={getGrade(game, m.id)} size="sm" />
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[13px] text-ink-500">
            {[getYear(game.releaseDate), game.developers[0]].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button icon={<ImageDown />} onClick={() => openShare(game.id)}>Gerar imagem</Button>
            <Link
              to={`/jogo/${game.id}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm text-ink-300 hover:text-ink-100"
            >
              Página do jogo <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

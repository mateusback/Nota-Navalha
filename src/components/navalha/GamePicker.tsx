import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Cover, Segmented } from '@/components/ui'
import { getMember } from '@/data/members'
import { matchesQuery } from '@/lib/filters'
import { formatGrade } from '@/lib/grade'
import { ratingEntries } from '@/lib/ratings'
import { getGrade } from '@/lib/stats'
import type { Game } from '@/types'
import { HostAvatar } from './HostAvatar'

type Order = 'recent' | 'title'

const ORDERS = [
  { value: 'recent', label: 'Recentes' },
  { value: 'title', label: 'A–Z' },
] as const

/** One game on the picker: its banner, the faces of who graded it, the title and the average. */
function PickerCard({ game, index }: { game: Game; index: number }) {
  const grade = getGrade(game)
  const hosts = ratingEntries(game.ratings)
    .map(([id]) => getMember(id))
    .filter((m) => !!m)

  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index, 12) * 0.03, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={`/nota-navalha/${game.id}`}
        aria-label={`${game.title}${grade ? `, média ${formatGrade(grade)}` : ''}`}
        className="group relative block pt-5"
      >
        {/* The hosts' stickers peek over the top edge, as in the Falha posts. */}
        <span aria-hidden className="absolute top-0 left-3 z-[2] flex -space-x-2">
          {hosts.map((member) => (
            <HostAvatar
              key={member.id}
              member={member}
              size={40}
              className="transition-transform duration-300 group-hover:-translate-y-1"
            />
          ))}
        </span>
        <span className="relative block overflow-hidden rounded-[14px] border-2 border-white/25 shadow-[0_20px_40px_-18px_rgb(0_0_0/0.9)] transition-[border-color,transform] duration-300 group-hover:-translate-y-1 group-hover:border-white/70">
          <Cover
            src={game.bannerUrl ?? game.coverUrl}
            title={game.title}
            width={640}
            decorative
            className="aspect-video rounded-none [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]"
          />
          <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3.5 pt-12 pb-3">
            <span className="truncate font-[family-name:var(--font-display)] text-[17px] font-semibold tracking-[0.03em] text-white uppercase">
              {game.title}
            </span>
            <span className="shrink-0 font-[family-name:var(--font-display)] text-[26px] leading-none font-semibold text-white tabular-nums">
              {grade ? formatGrade(grade) : '—'}
            </span>
          </span>
        </span>
      </Link>
    </motion.li>
  )
}

/** Entry of the Nota Navalha: pick the game whose chart to open. */
export function GamePicker({ games }: { games: Game[] }) {
  const [query, setQuery] = useState('')
  const [order, setOrder] = useState<Order>('recent')
  const deferred = useDeferredValue(query)

  const visible = useMemo(() => {
    const list = games.filter((g) => matchesQuery(g, deferred))
    return order === 'title'
      ? list.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
      : list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }, [games, deferred, order])

  return (
    <section
      aria-label="Escolher jogo"
      className="concrete-forest relative overflow-hidden rounded-[var(--radius-card)] px-5 pt-7 pb-10 sm:px-10 sm:pt-9"
    >
      <div className="relative z-[2] mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="poster-tab self-start text-[22px] sm:text-[26px]">Escolha o jogo</h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative block w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 z-[1] size-4 -translate-y-1/2 text-ink-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar jogo…"
              aria-label="Buscar jogo"
              className="h-10 w-full rounded-full border border-white/10 bg-black/40 pr-4 pl-10 text-sm text-ink-100 placeholder:text-ink-500 focus:border-white/30 focus:outline-none"
            />
          </label>
          <Segmented label="Ordem dos jogos" value={order} options={ORDERS} onChange={setOrder} />
        </div>
      </div>

      {visible.length ? (
        <ul className="relative z-[2] grid grid-cols-1 gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((game, i) => (
            <PickerCard key={game.id} game={game} index={i} />
          ))}
        </ul>
      ) : (
        <p className="relative z-[2] py-16 text-center text-sm text-ink-300">Nenhum jogo com esse nome.</p>
      )}
    </section>
  )
}

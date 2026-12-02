import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { GradeMark } from '@/components/game/GradeMark'
import { Cover, Segmented } from '@/components/ui'
import { getMember, MEMBERS } from '@/data/members'
import { cn } from '@/lib/cn'
import { formatGrade, gradeSortValue, gradeToPosition, positionToGrade } from '@/lib/grade'
import { gamePosition, isRated, ratingEntries, type RatingView } from '@/lib/ratings'
import type { Game, Grade } from '@/types'
import { BoardSurface } from './BoardSurface'
import { BoardViewport } from './BoardViewport'
import { HostAvatar } from './HostAvatar'

const VIEWS: { value: RatingView; label: string }[] = [
  { value: 'average', label: 'Média' },
  ...MEMBERS.map((m) => ({ value: m.id as RatingView, label: m.name })),
]

interface Cell {
  key: string
  grade: Grade
  games: Game[]
}

/** A tile is a little smaller than its cell, so neighbouring cells never touch. */
const TILE = '8.4%'

/**
 * Every game on one chart, at the hosts' average or at one host's grade.
 * Games snap to their cell as square cover tiles; a cell with several games
 * becomes a small fanned stack with a count, opening a list on hover or tap.
 * A ranking under the board gives the same information in reading order.
 */
export function OverviewBoard({ games }: { games: Game[] }) {
  const [view, setView] = useState<RatingView>('average')
  const [openCell, setOpenCell] = useState<string | null>(null)

  const { cells, ranked, unrated } = useMemo(() => {
    const byCell = new Map<string, Cell>()
    const ranked: { game: Game; grade: Grade }[] = []
    const unrated: Game[] = []
    for (const game of games) {
      const position = gamePosition(game, view)
      if (!position) {
        // Graded by someone else: listed under "Sem nota de X". Never graded: not part of the Nota Navalha.
        if (isRated(game)) unrated.push(game)
        continue
      }
      const grade = positionToGrade(position)
      const key = formatGrade(grade)
      const cell = byCell.get(key) ?? { key, grade, games: [] }
      cell.games.push(game)
      byCell.set(key, cell)
      ranked.push({ game, grade })
    }
    for (const cell of byCell.values()) cell.games.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    ranked.sort((a, b) => gradeSortValue(b.grade) - gradeSortValue(a.grade) || a.game.title.localeCompare(b.game.title, 'pt-BR'))
    return { cells: [...byCell.values()], ranked, unrated }
  }, [games, view])

  // Tap outside closes an open stack (touch screens have no hover-out).
  useEffect(() => {
    if (!openCell) return
    const close = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.('[data-cell]')) setOpenCell(null)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpenCell(null)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [openCell])

  const viewLabel = view === 'average' ? 'média dos apresentadores' : VIEWS.find((v) => v.value === view)?.label

  return (
    <>
      <BoardViewport
        toolbar={
          <>
            <Segmented label="Mostrar notas de" value={view} options={VIEWS} onChange={setView} />
            <p className="text-[13px] text-ink-500">
              <span className="text-ink-200 tabular-nums">{ranked.length}</span> no gráfico
            </p>
          </>
        }
      >
        {(zoom) => (
          <BoardSurface zoom={zoom} label={`Todos os jogos na Nota Navalha (${viewLabel})`}>
            <AnimatePresence>
              {cells.map((cell, index) => (
                <CellStack
                  key={cell.key}
                  cell={cell}
                  index={index}
                  open={openCell === cell.key}
                  onOpenChange={(open) => setOpenCell(open ? cell.key : null)}
                />
              ))}
            </AnimatePresence>
          </BoardSurface>
        )}
      </BoardViewport>

      {ranked.length > 0 && (
        <section aria-labelledby="ranking-title" className="mt-10">
          <h2 id="ranking-title" className="eyebrow mb-4 font-sans">
            Ranking · {viewLabel}
          </h2>
          <ol className="grid gap-x-6 gap-y-1 md:grid-cols-2">
            {ranked.map(({ game, grade }, i) => (
              <motion.li
                key={game.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(i, 16) * 0.02 }}
              >
                <Link
                  to={`/nota-navalha/${game.id}`}
                  className="group flex items-center gap-3 rounded-[12px] px-2 py-2 transition-colors hover:bg-white/[0.04]"
                >
                  <span className="w-6 text-right text-[12px] text-ink-500 tabular-nums">{i + 1}</span>
                  <Thumb game={game} className="size-11 shrink-0 rounded-[8px]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] text-ink-100 group-hover:text-paper">{game.title}</span>
                    <span className="mt-0.5 flex items-center gap-2.5 text-[11px] text-ink-500">
                      {ratingEntries(game.ratings).map(([id, pos]) => {
                        const m = getMember(id)
                        return m ? (
                          <span key={id} className="inline-flex items-center gap-1" title={`${m.name}: ${formatGrade(positionToGrade(pos))}`}>
                            <HostAvatar member={m} size={16} />
                            {formatGrade(positionToGrade(pos))}
                          </span>
                        ) : null
                      })}
                    </span>
                  </span>
                  <GradeMark grade={grade} size="sm" className="shrink-0 text-lg" />
                </Link>
              </motion.li>
            ))}
          </ol>
        </section>
      )}

      {unrated.length > 0 && (
        <section aria-labelledby="unrated-title" className="mt-10">
          <h2 id="unrated-title" className="eyebrow mb-4 font-sans">
            Sem nota {view !== 'average' && `de ${VIEWS.find((v) => v.value === view)?.label}`} · {unrated.length}
          </h2>
          <ul className="flex flex-wrap gap-3">
            {unrated.map((game) => (
              <li key={game.id}>
                <Link
                  to={`/nota-navalha/${game.id}`}
                  className="flex items-center gap-2.5 rounded-full border border-white/10 py-1 pr-4 pl-1 text-[13px] text-ink-300 transition-colors hover:border-white/30 hover:text-ink-100"
                >
                  <Thumb game={game} className="size-8 rounded-full" />
                  {game.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

const initials = (title: string) =>
  title
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

/** Square cover, or the title's initials on the Falha green when there is none. */
function Thumb({ game, className }: { game: Game; className?: string }) {
  if (game.coverUrl) return <Cover src={game.coverUrl} title={game.title} width={420} decorative fallbackTitle={false} className={className} />
  return (
    <span
      aria-hidden
      className={cn(
        'flex items-center justify-center bg-gradient-to-br from-[#1d4a3a] to-[#0d2620] font-[family-name:var(--font-display)] font-semibold text-white/85 [container-type:inline-size]',
        className,
      )}
    >
      <span className="text-[38cqw] leading-none">{initials(game.title)}</span>
    </span>
  )
}

interface CellStackProps {
  cell: Cell
  index: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** One cell's games: a single tile, or a fanned stack that opens into a list. */
function CellStack({ cell, index, open, onOpenChange }: CellStackProps) {
  const { x, y } = gradeToPosition(cell.grade)
  const [first, ...rest] = cell.games
  const many = rest.length > 0
  const grade = formatGrade(cell.grade)
  // Keep the popover on the board: open downward in the top half, toward the centre near the sides.
  const below = y < 0.5
  const align = x > 0.7 ? 'right-0' : x < 0.3 ? 'left-0' : 'left-1/2 -translate-x-1/2'

  const tile = (game: Game, depth: number) => (
    <motion.span
      key={game.id}
      className={cn(
        'absolute inset-0 overflow-hidden rounded-[6px] border bg-ink-800',
        depth === 0 ? 'border-white/40 shadow-[0_8px_18px_-6px_rgb(0_0_0/0.9)]' : 'border-white/20',
      )}
      style={{ zIndex: 3 - depth }}
      initial={false}
      animate={{ rotate: depth === 0 ? 0 : depth === 1 ? -9 : 8, x: depth * 3, y: depth * -2, scale: 1 - depth * 0.06 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
    >
      <Thumb game={game} className="size-full" />
    </motion.span>
  )

  const face = (
    <span className="relative block aspect-square w-full">
      {[first, ...rest].slice(0, 3).map((g, i) => tile(g, i)).reverse()}
      {many && (
        <span className="absolute -top-2 -right-2 z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-paper px-1 text-[11px] font-semibold text-ink-950 tabular-nums shadow-md">
          {cell.games.length}
        </span>
      )}
    </span>
  )

  return (
    <motion.div
      data-cell
      className={cn('absolute -translate-x-1/2 -translate-y-1/2', open ? 'z-30' : 'z-10 hover:z-20 focus-within:z-20')}
      style={{ width: TILE }}
      initial={{ opacity: 0, scale: 0.6, left: `${x * 100}%`, top: `${y * 100}%` }}
      animate={{ opacity: 1, scale: 1, left: `${x * 100}%`, top: `${y * 100}%` }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24, delay: Math.min(index, 20) * 0.025 }}
      onMouseEnter={many ? () => onOpenChange(true) : undefined}
      onMouseLeave={many ? () => onOpenChange(false) : undefined}
    >
      {many ? (
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${cell.games.length} jogos com nota ${grade}`}
          onClick={() => onOpenChange(true)}
          className="group block w-full transition-transform duration-300 hover:-translate-y-0.5"
        >
          {face}
        </button>
      ) : (
        <Link
          to={`/nota-navalha/${first.id}`}
          aria-label={`${first.title}, nota ${grade}. Abrir gráfico do jogo.`}
          className="group block w-full transition-transform duration-300 hover:-translate-y-0.5 hover:scale-110"
        >
          {face}
          <span className="poster-tab pointer-events-none absolute top-full left-1/2 mt-1.5 max-w-[180px] -translate-x-1/2 truncate rounded-sm text-[11px] whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            {first.title} · {grade}
          </span>
        </Link>
      )}

      <AnimatePresence>
        {open && many && (
          <motion.div
            initial={{ opacity: 0, y: below ? -6 : 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: below ? -6 : 6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={cn('absolute w-[230px]', align, below ? 'top-full pt-2' : 'bottom-full pb-2')}
          >
            <div className="overflow-hidden rounded-[12px] border border-white/15 bg-ink-900/95 shadow-[0_24px_48px_-12px_rgb(0_0_0/0.9)] backdrop-blur">
              <p className="border-b border-white/10 px-3 py-2 text-[11px] tracking-wide text-ink-400 uppercase">
                Nota <span className="font-semibold text-ink-100">{grade}</span> · {cell.games.length} jogos
              </p>
              <ul className="max-h-64 overflow-auto py-1">
                {cell.games.map((g) => (
                  <li key={g.id}>
                    <Link
                      to={`/nota-navalha/${g.id}`}
                      className="flex items-center gap-2.5 px-3 py-1.5 text-[13px] text-ink-200 transition-colors hover:bg-white/[0.06] hover:text-paper"
                    >
                      <Thumb game={g} className="size-8 shrink-0 rounded-[6px]" />
                      <span className="truncate">{g.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

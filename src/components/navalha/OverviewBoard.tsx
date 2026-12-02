import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Segmented } from '@/components/ui'
import { BOARD_CARD } from '@/data/board'
import { MEMBERS } from '@/data/members'
import { formatGrade, positionToGrade } from '@/lib/grade'
import { gamePosition, type RatingView } from '@/lib/ratings'
import type { BoardPosition, Game } from '@/types'
import { BoardSurface } from './BoardSurface'
import { BoardViewport } from './BoardViewport'
import { GameChip } from './GameChip'

const VIEWS: { value: RatingView; label: string }[] = [
  { value: 'average', label: 'Média' },
  ...MEMBERS.map((m) => ({ value: m.id as RatingView, label: m.name })),
]

interface Placed {
  game: Game
  position: BoardPosition
}

/** Every game on one chart, at the hosts' average or at one host's grade. */
export function OverviewBoard({ games }: { games: Game[] }) {
  const [view, setView] = useState<RatingView>('average')

  const { placed, unrated } = useMemo(() => {
    const placed: Placed[] = []
    const unrated: Game[] = []
    for (const game of games) {
      const position = gamePosition(game, view)
      if (position) placed.push({ game, position })
      else unrated.push(game)
    }
    placed.sort((a, b) => a.game.updatedAt.localeCompare(b.game.updatedAt))
    return { placed, unrated }
  }, [games, view])

  return (
    <>
      <BoardViewport
        toolbar={
          <>
            <Segmented label="Mostrar notas de" value={view} options={VIEWS} onChange={setView} />
            <p className="text-[13px] text-ink-500">
              <span className="text-ink-200 tabular-nums">{placed.length}</span> no gráfico
            </p>
          </>
        }
      >
        {(zoom) => (
          <BoardSurface
            zoom={zoom}
            label={`Todos os jogos na Nota Navalha (${view === 'average' ? 'média dos apresentadores' : VIEWS.find((v) => v.value === view)?.label})`}
          >
            {placed.map(({ game, position }, index) => (
              <motion.div
                key={game.id}
                className="absolute hover:z-20 focus-within:z-20"
                // Starts where it is; switching the view then glides cards to their new grade.
                initial={{ opacity: 0, left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
                animate={{ opacity: 1, left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
                transition={{
                  opacity: { duration: 0.35, delay: Math.min(index, 20) * 0.025 },
                  left: { type: 'spring', stiffness: 200, damping: 26 },
                  top: { type: 'spring', stiffness: 200, damping: 26 },
                }}
              >
                <div style={{ transform: `translate(-50%, -${BOARD_CARD.coverHeight / 2}px)` }}>
                <Link
                  to={`/nota-navalha/${game.id}`}
                  aria-label={`${game.title}, nota ${formatGrade(positionToGrade(position))}. Abrir gráfico do jogo.`}
                  className="block rounded-[10px] transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <GameChip game={game} />
                </Link>
                </div>
              </motion.div>
            ))}
          </BoardSurface>
        )}
      </BoardViewport>

      {unrated.length > 0 && (
        <section aria-labelledby="unrated-title" className="surface mt-6 p-5">
          <h2 id="unrated-title" className="mb-4 font-sans text-sm font-medium text-ink-100">
            Sem nota {view !== 'average' && `de ${VIEWS.find((v) => v.value === view)?.label}`}
            <span className="ml-1.5 text-ink-500 tabular-nums">{unrated.length}</span>
          </h2>
          <ul className="flex flex-wrap gap-3">
            {unrated.map((game) => (
              <li key={game.id}>
                <Link to={`/nota-navalha/${game.id}`} className="block rounded-[10px] transition-transform duration-300 hover:-translate-y-0.5">
                  <GameChip game={game} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

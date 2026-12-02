import { motion } from 'framer-motion'
import { Dices } from 'lucide-react'
import { Link } from 'react-router'
import { HostAvatar } from '@/components/navalha/HostAvatar'
import { Cover, StatusBadge } from '@/components/ui'
import { getMember } from '@/data/members'
import { isFinished, STATUSES } from '@/data/statuses'
import { cn } from '@/lib/cn'
import { todayISO } from '@/lib/format'
import { useCanEdit } from '@/store/useEditorStore'
import { useJournalStore } from '@/store/useJournalStore'
import type { Game, GameStatus } from '@/types'

/** Status pill; editors change it right on the card (a native select, so it works everywhere). */
function StatusControl({ game }: { game: Game }) {
  const canEdit = useCanEdit()
  const updateGame = useJournalStore((s) => s.updateGame)
  if (!canEdit) return <StatusBadge status={game.status} className="shrink-0" />

  const onChange = (status: GameStatus) =>
    updateGame(game.id, {
      status,
      completedAt: isFinished(status) ? (game.completedAt ?? todayISO()) : game.completedAt,
    })

  return (
    <label className="relative shrink-0 cursor-pointer rounded-full transition-transform hover:scale-105 focus-within:ring-2 focus-within:ring-paper/60">
      <StatusBadge status={game.status} className="pointer-events-none pr-6" />
      <span aria-hidden className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[9px] text-ink-300">
        ▼
      </span>
      <select
        aria-label={`Status de ${game.title}`}
        value={game.status}
        onChange={(e) => onChange(e.target.value as GameStatus)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {STATUSES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Landscape cover, as in the Falha "Promessas" artwork: who recommended it in the corner, the dice for random picks. */
export function PromiseCard({ game, index }: { game: Game; index: number }) {
  const recommender = getMember(game.promise?.recommendedBy)
  const dice = game.promise?.pick === 'dice'
  const done = isFinished(game.status)

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.55, delay: Math.min(index, 12) * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <div
        className={cn(
          'overflow-hidden rounded-[14px] border-2 bg-ink-900 shadow-[var(--shadow-soft)] transition-[transform,border-color,box-shadow] duration-500 ease-(--ease-editorial) hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]',
          done ? 'border-paper/80' : 'border-white/15 hover:border-white/35',
        )}
      >
        <Link to={`/jogo/${game.id}`} className="relative block" aria-label={game.title}>
          <Cover
            src={game.coverUrl}
            title={game.title}
            className={cn(
              'aspect-[16/9] [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]',
              game.status === 'abandoned' && 'grayscale',
            )}
          />
          {/* Who recommended it, or the dice. */}
          {recommender && (
            <span title={`Recomendação de ${recommender.name}`} className="absolute top-1.5 left-1.5">
              <HostAvatar member={recommender} size={34} />
              <span className="sr-only">Recomendação de {recommender.name}</span>
            </span>
          )}
          {dice && (
            <span
              title="Escolhido no dado"
              className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-lg border-2 border-white bg-ink-950/80 text-white shadow-lg backdrop-blur-sm"
            >
              <Dices className="size-4.5" aria-hidden />
              <span className="sr-only">Escolhido no dado</span>
            </span>
          )}
          {done && (
            <motion.span
              initial={{ scale: 1.6, opacity: 0, rotate: -12 }}
              animate={{ scale: 1, opacity: 1, rotate: -6 }}
              transition={{ type: 'spring', stiffness: 400, damping: 14, delay: 0.3 }}
              className="poster-tab absolute top-2.5 right-2.5 bg-paper text-[12px] text-ink-950"
            >
              Cumprida
            </motion.span>
          )}
        </Link>
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
          <Link to={`/jogo/${game.id}`} className="min-w-0 truncate text-[14px] font-medium text-ink-100 hover:underline">
            {game.title}
          </Link>
          <StatusControl game={game} />
        </div>
      </div>
    </motion.li>
  )
}

import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { Cover, StatusBadge } from '@/components/ui'
import { cn } from '@/lib/cn'
import { getYear } from '@/lib/format'
import { getGrade } from '@/lib/stats'
import type { Game } from '@/types'
import { HostAvatar } from '@/components/navalha/HostAvatar'
import { MEMBERS } from '@/data/members'
import type { ReactNode } from 'react'
import { GradeMark } from './GradeMark'

interface GameCardProps {
  game: Game
  index?: number
  className?: string
  /** Global status badge on the cover (the library hides it: shelves are per person). */
  showStatus?: boolean
  /** Extra row under the title (e.g. list controls). */
  footer?: ReactNode
}

/** Landscape card used across the library and home. */
export function GameCard({ game, index = 0, className, showStatus = true, footer }: GameCardProps) {
  const grade = getGrade(game)
  const fans = MEMBERS.filter((m) => game.lists[m.id]?.favorite)
  const year = getYear(game.releaseDate)

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: Math.min(index, 12) * 0.035, ease: [0.22, 1, 0.36, 1] }}
      className={cn('group relative', className)}
    >
      <Link to={`/jogo/${game.id}`} className="block rounded-[var(--radius-card)]">
        <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-white/[0.07] shadow-[var(--shadow-soft)] transition-[transform,box-shadow,border-color] duration-500 ease-(--ease-editorial) group-hover:-translate-y-1 group-hover:border-white/15 group-hover:shadow-[var(--shadow-lift)]">
          <Cover
            src={game.coverUrl}
            title={game.title}
            decorative
            className="aspect-[16/9] [&_img]:transition-transform [&_img]:duration-700 [&_img]:ease-(--ease-editorial) group-hover:[&_img]:scale-[1.035]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/50 via-transparent to-transparent" />
          {showStatus && <StatusBadge status={game.status} className="absolute top-3 left-3" />}
          {fans.length > 0 && (
            <span
              className="absolute top-2 right-2 flex -space-x-2"
              title={`Favorito de ${fans.map((m) => m.name).join(', ')}`}
            >
              {fans.map((m) => (
                <HostAvatar key={m.id} member={m} size={30} />
              ))}
              <span className="sr-only">Favorito de {fans.map((m) => m.name).join(', ')}</span>
            </span>
          )}
        </div>
        <div className="mt-3 flex items-start justify-between gap-3 px-0.5">
          <div className="min-w-0">
            <h3 className="truncate font-sans text-[15px] font-medium text-ink-100">{game.title}</h3>
            <p className="mt-0.5 truncate text-[13px] text-ink-500">
              {[year, game.developers[0]].filter(Boolean).join(' · ') || 'Sem informações'}
            </p>
          </div>
          <GradeMark grade={grade} size="sm" className="mt-0.5 shrink-0 text-base" />
        </div>
      </Link>
      {footer && <div className="mt-2 px-0.5">{footer}</div>}
    </motion.article>
  )
}

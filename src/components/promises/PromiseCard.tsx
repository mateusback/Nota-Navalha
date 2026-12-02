import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { Cover, StatusBadge } from '@/components/ui'
import { getMember } from '@/data/members'
import { isFinished } from '@/data/statuses'
import { cn } from '@/lib/cn'
import type { Game } from '@/types'

/** Landscape cover with the host's avatar, as in the Falha "Promessas" artwork. */
export function PromiseCard({ game, index }: { game: Game; index: number }) {
  const member = getMember(game.promise?.member)
  const done = isFinished(game.status)

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.55, delay: Math.min(index, 12) * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      {member && (
        <img
          src={member.avatar}
          alt={`Promessa de ${member.name}`}
          title={member.name}
          className="absolute -top-4 left-1/2 z-10 size-11 -translate-x-1/2 rounded-full border-2 border-ink-950 object-cover shadow-lg transition-transform duration-500 ease-(--ease-editorial) group-hover:-translate-y-1"
        />
      )}
      <Link
        to={`/jogo/${game.id}`}
        className="block overflow-hidden rounded-[var(--radius-card)] border border-white/15 shadow-[var(--shadow-soft)] transition-[transform,border-color,box-shadow] duration-500 ease-(--ease-editorial) hover:-translate-y-1 hover:border-white/35 hover:shadow-[var(--shadow-lift)]"
      >
        <div className="relative">
          <Cover
            src={game.coverUrl}
            title={game.title}
            className={cn(
              'aspect-[16/9] transition-[filter] duration-500 [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.03]',
              game.status === 'abandoned' && 'grayscale',
            )}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
            <h3 className="min-w-0 truncate font-sans text-[15px] font-medium text-ink-100">{game.title}</h3>
            <StatusBadge status={game.status} className="shrink-0" />
          </div>
          {done && <span className="absolute top-3 right-3 rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold tracking-widest text-ink-950 uppercase">Cumprida</span>}
        </div>
      </Link>
    </motion.li>
  )
}

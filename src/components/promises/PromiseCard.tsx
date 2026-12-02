import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { HostAvatar } from '@/components/navalha/HostAvatar'
import { Cover, StatusBadge } from '@/components/ui'
import { getMember } from '@/data/members'
import { isFinished, STATUSES } from '@/data/statuses'
import { cn } from '@/lib/cn'
import { todayISO } from '@/lib/format'
import { sfx } from '@/lib/sfx'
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
      <StatusBadge status={game.status} className="pointer-events-none pr-6 backdrop-blur-sm" />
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

const GOLD = '#f2c94c'
const SILVER = '#dfe7ee'

/** Confetti burst from the stamp: a dozen little paper bits flying out and falling. */
function Confetti({ color }: { color: string }) {
  const bits = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2
    const dist = 60 + (i % 3) * 22
    return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.7, rot: (i * 67) % 360, c: [color, '#ffffff', '#7DB497'][i % 3] }
  })
  return (
    <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block h-2 w-1 rounded-[1px]"
          style={{ background: b.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 40], opacity: [1, 1, 0], rotate: b.rot + 240, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.2, 0.8, 0.4, 1] }}
        />
      ))}
    </span>
  )
}

/** The rubber stamp on a finished promise. */
function DoneStamp({ platinum, celebrate }: { platinum: boolean; celebrate: boolean }) {
  const color = platinum ? SILVER : GOLD
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {celebrate && <Confetti color={color} />}
      <motion.span
        initial={celebrate ? { scale: 2.4, opacity: 0, rotate: -20 } : false}
        animate={{ scale: 1, opacity: 1, rotate: -8 }}
        transition={{ type: 'spring', stiffness: 520, damping: 16 }}
        className="flex items-center gap-[0.35em] rounded-[6px] border-[3px] bg-ink-950/55 px-[0.5em] py-[0.08em] font-[family-name:var(--font-display)] text-[clamp(20px,2.4vw,30px)] font-bold tracking-[0.08em] uppercase shadow-[0_10px_30px_-8px_rgb(0_0_0/0.8)] backdrop-blur-[2px]"
        style={{ color, borderColor: color, textShadow: `0 0 18px ${color}55` }}
      >
        <Check className="size-[0.85em]" strokeWidth={3.5} aria-hidden />
        {platinum ? 'Platina' : 'Zerado'}
      </motion.span>
    </span>
  )
}

/** Landscape cover, as in the Falha "Promessas" artwork: who picked it in the corner (another host, or the host themselves). */
export function PromiseCard({ game, index }: { game: Game; index: number }) {
  const recommender = getMember(game.promise?.recommendedBy)
  const owner = getMember(game.promise?.member)
  const personal = game.promise?.pick === 'personal'
  const done = isFinished(game.status)
  const platinum = game.status === 'platinum'
  const playing = game.status === 'playing'

  // Celebrate only when it becomes finished while the page is open, not on every load.
  const wasDone = useRef(done)
  const [celebrate, setCelebrate] = useState(0)
  useEffect(() => {
    if (done && !wasDone.current) {
      setCelebrate(Date.now())
      sfx.complete()
      navigator.vibrate?.([10, 40, 20])
    }
    wasDone.current = done
  }, [done])

  const ring = platinum ? SILVER : GOLD

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.55, delay: Math.min(index, 12) * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <motion.div
        animate={celebrate ? { scale: [1, 0.96, 1.03, 1] } : {}}
        transition={{ duration: 0.5 }}
        className={cn(
          'relative aspect-[16/9] overflow-hidden rounded-[14px] border-2 bg-ink-900 shadow-[var(--shadow-soft)] transition-[transform,border-color,box-shadow] duration-500 ease-(--ease-editorial) hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]',
          !done && 'border-white/15 hover:border-white/35',
        )}
        style={done ? { borderColor: ring, boxShadow: `0 0 0 1px ${ring}33, 0 14px 40px -12px ${ring}66` } : undefined}
      >
        <Link to={`/jogo/${game.id}`} className="absolute inset-0 block" aria-label={game.title}>
          <Cover
            src={game.coverUrl}
            title={game.title}
            className={cn(
              'size-full [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]',
              game.status === 'abandoned' && 'opacity-60 grayscale',
            )}
          />
        </Link>

        {/* A sheen sweeping across finished cards now and then. */}
        {done && (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            initial={{ left: '-40%' }}
            animate={{ left: '140%' }}
            transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 4.5, ease: 'easeInOut', delay: 0.6 + index * 0.2 }}
          />
        )}

        <AnimatePresence>{done && <DoneStamp key={celebrate || 'done'} platinum={platinum} celebrate={!!celebrate} />}</AnimatePresence>

        {/* Who picked it: the recommender, or the host for a personal pick. */}
        {recommender && (
          <span title={`Recomendação de ${recommender.name}`} className="pointer-events-none absolute top-1.5 left-1.5">
            <HostAvatar member={recommender} size={34} />
            <span className="sr-only">Recomendação de {recommender.name}</span>
          </span>
        )}
        {personal && owner && (
          <span title={`Escolha pessoal de ${owner.name}`} className="pointer-events-none absolute top-1.5 left-1.5 flex items-center gap-1">
            <HostAvatar member={owner} size={34} />
            <span className="rounded-full bg-ink-950/70 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">Escolha pessoal</span>
          </span>
        )}
        {playing && (
          <span className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-full bg-ink-950/70 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#C9A35A]" />
              <span className="relative size-2 rounded-full bg-[#C9A35A]" />
            </span>
            Jogando
          </span>
        )}

        {/* Title and status over the cover, so cards and empty slots are the same size. */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink-950/95 via-ink-950/60 to-transparent px-3 pt-8 pb-2.5">
          <Link to={`/jogo/${game.id}`} className="min-w-0 truncate text-[14px] font-semibold text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.8)] hover:underline">
            {game.title}
          </Link>
          <StatusControl game={game} />
        </div>
      </motion.div>
    </motion.li>
  )
}

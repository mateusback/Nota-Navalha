import { AnimatePresence, motion } from 'framer-motion'
import { Dices, Plus } from 'lucide-react'
import { useState } from 'react'
import { HostAvatar } from '@/components/navalha/HostAvatar'
import { MEMBERS, type Member, type MemberId } from '@/data/members'
import { isFinished } from '@/data/statuses'
import { cn } from '@/lib/cn'
import { useCanEdit } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'
import type { Game, PromiseInfo } from '@/types'
import { PromiseCard } from './PromiseCard'

/** Order inside a column: recommendations (in host order), then the rest, the dice last. */
const rank = (game: Game) => {
  const p = game.promise
  if (p?.pick === 'dice') return 99
  if (p?.recommendedBy) return MEMBERS.findIndex((m) => m.id === p.recommendedBy)
  return 50
}

interface Slot {
  key: string
  label: string
  dice: boolean
  promise: PromiseInfo
  recommender?: Member
}

/** The expected promises still missing: one recommendation from each other host and one dice pick. */
function missingSlots(member: Member, year: number, games: Game[]): Slot[] {
  const slots: Slot[] = []
  for (const other of MEMBERS) {
    if (other.id === member.id || games.some((g) => g.promise?.recommendedBy === other.id)) continue
    slots.push({
      key: other.id,
      label: `Recomendação de ${other.name}`,
      dice: false,
      recommender: other,
      promise: { year, member: member.id as MemberId, pick: 'recommended', recommendedBy: other.id as MemberId },
    })
  }
  if (!games.some((g) => g.promise?.pick === 'dice')) {
    slots.push({ key: 'dice', label: 'Escolha do dado', dice: true, promise: { year, member: member.id as MemberId, pick: 'dice' } })
  }
  return slots
}

function EmptySlot({ slot }: { slot: Slot }) {
  const canEdit = useCanEdit()
  const openAddGame = useUiStore((s) => s.openAddGame)
  const content = (
    <>
      <span className="flex items-center justify-center">
        {slot.dice ? (
          <Dices className="size-7 text-white/50" aria-hidden />
        ) : (
          slot.recommender && <HostAvatar member={slot.recommender} size={40} muted />
        )}
      </span>
      <span className="text-[12px] text-white/60">{slot.label}</span>
      {canEdit && (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/80">
          <Plus className="size-3.5" aria-hidden /> Escolher jogo
        </span>
      )}
    </>
  )
  const className =
    'flex aspect-[16/9] w-full flex-col items-center justify-center gap-1.5 rounded-[14px] border-2 border-dashed border-white/20 text-center transition-colors'
  return (
    <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {canEdit ? (
        <button
          type="button"
          onClick={() => openAddGame({ status: 'owned', promise: slot.promise })}
          className={cn(className, 'hover:border-white/50 hover:bg-white/[0.04]')}
        >
          {content}
        </button>
      ) : (
        <div className={className}>{content}</div>
      )}
    </motion.li>
  )
}

/** Editors can add as many promises as they like: from anyone, or another dice roll. */
function AddMore({ member, year }: { member: Member; year: number }) {
  const openAddGame = useUiStore((s) => s.openAddGame)
  const [open, setOpen] = useState(false)
  const add = (promise: PromiseInfo) => {
    setOpen(false)
    openAddGame({ status: 'owned', promise })
  }
  const base = { year, member: member.id as MemberId }
  const chip =
    'inline-flex items-center gap-1.5 rounded-full border border-white/20 py-1 pr-3 pl-1 text-[12px] text-white/85 transition-colors hover:border-white/50 hover:bg-white/[0.06]'
  return (
    <div className="mt-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/15 py-2 text-[12px] font-medium text-white/75 transition-colors hover:border-white/40 hover:text-white"
      >
        <Plus className={cn('size-3.5 transition-transform', open && 'rotate-45')} aria-hidden />
        {open ? 'Cancelar' : 'Mais uma promessa'}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap justify-center gap-2 pt-3">
              {MEMBERS.filter((m) => m.id !== member.id).map((m) => (
                <button key={m.id} type="button" className={chip} onClick={() => add({ ...base, pick: 'recommended', recommendedBy: m.id as MemberId })}>
                  <HostAvatar member={m} size={22} /> Recomendação de {m.name}
                </button>
              ))}
              <button type="button" className={cn(chip, 'pl-2.5')} onClick={() => add({ ...base, pick: 'dice' })}>
                <Dices className="size-4" aria-hidden /> Dado
              </button>
              <button type="button" className={cn(chip, 'pl-3')} onClick={() => add(base)}>
                Outra
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface PromiseColumnProps {
  member: Member
  year: number
  games: Game[]
  index: number
}

/** One host's promises for the year, with their sticker on top, as in the artwork. */
export function PromiseColumn({ member, year, games, index }: PromiseColumnProps) {
  const sorted = [...games].sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title, 'pt-BR'))
  const done = games.filter((g) => isFinished(g.status)).length
  const playing = games.filter((g) => g.status === 'playing').length
  const slots = missingSlots(member, year, games)
  const canEdit = useCanEdit()

  return (
    <section aria-label={`Promessas de ${member.name}`} className="flex flex-col">
      <header className="mb-5 flex flex-col items-center gap-2">
        <motion.span
          animate={{ y: [0, -5, 0], rotate: [0, index % 2 ? 3 : -3, 0] }}
          transition={{ duration: 3.2 + index * 0.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <HostAvatar member={member} size={84} />
        </motion.span>
        <h2 className="poster-tab text-xl">{member.name}</h2>
        <p className="text-[12px] text-white/70 tabular-nums">
          {done}/{games.length} {done === 1 ? 'cumprida' : 'cumpridas'}
          {playing > 0 && ` · ${playing} jogando`}
        </p>
        <div
          className="h-[3px] w-28 overflow-hidden rounded-full bg-white/15"
          role="progressbar"
          aria-label={`Promessas cumpridas por ${member.name}`}
          aria-valuemin={0}
          aria-valuemax={games.length}
          aria-valuenow={done}
        >
          <motion.div
            className="h-full rounded-full bg-paper"
            initial={{ width: 0 }}
            animate={{ width: games.length ? `${(done / games.length) * 100}%` : 0 }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.3 + index * 0.1 }}
          />
        </div>
      </header>
      <ul className="flex flex-col gap-5">
        <AnimatePresence mode="popLayout">
          {sorted.map((g, i) => (
            <PromiseCard key={g.id} game={g} index={index * 3 + i} />
          ))}
          {slots.map((slot) => (
            <EmptySlot key={slot.key} slot={slot} />
          ))}
        </AnimatePresence>
      </ul>
      {canEdit && <AddMore member={member} year={year} />}
    </section>
  )
}

import { motion } from 'framer-motion'
import { Check, Trophy } from 'lucide-react'
import { Thumb } from '@/components/game/Thumb'
import { HostAvatar } from '@/components/navalha/HostAvatar'
import type { AwardNominee } from '@/data/awards'
import type { Member } from '@/data/members'
import { cn } from '@/lib/cn'

export const GOLD = '#d9b45a'

interface NomineeCardProps {
  nominee: AwardNominee
  cover?: string
  /** Hosts who picked this nominee. */
  pickedBy: Member[]
  /** Chosen in the current mode (this host's pick, the winner, or my vote). */
  selected: boolean
  winner: boolean
  /** The category has a winner and it is someone else. */
  lost: boolean
  /** Share of the public's votes in the category, 0–1 (null: no votes yet). */
  share: number | null
  index: number
  onSelect: () => void
  actionLabel: string
}

/** One nominee: cover, who picked it, the public's share and, after the show, the trophy. */
export function NomineeCard({ nominee, cover, pickedBy, selected, winner, lost, share, index, onSelect, actionLabel }: NomineeCardProps) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -40px 0px' }}
      transition={{ duration: 0.4, delay: Math.min(index, 6) * 0.04, ease: [0.22, 1, 0.36, 1] }}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`${nominee.title}${nominee.by ? `, ${nominee.by}` : ''}. ${actionLabel}`}
        className={cn(
          'group relative block w-full overflow-hidden rounded-[12px] border-2 text-left transition-[transform,border-color,box-shadow,opacity,filter] duration-300 ease-(--ease-editorial) hover:-translate-y-0.5 active:scale-[0.98]',
          selected ? 'border-paper shadow-[0_12px_32px_-12px_rgb(255_255_255/0.35)]' : 'border-white/10 hover:border-white/30',
          lost && 'opacity-55 grayscale-[0.6] hover:opacity-90 hover:grayscale-0',
        )}
        style={winner ? { borderColor: GOLD, boxShadow: `0 0 0 1px ${GOLD}55, 0 16px 40px -14px ${GOLD}99` } : undefined}
      >
        <Thumb src={cover} title={nominee.coverQuery ?? nominee.title} className="aspect-[16/9] w-full transition-transform duration-700 group-hover:scale-[1.04]" />
        <span className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent" />

        {pickedBy.length > 0 && (
          <span className="absolute top-1.5 left-1.5 flex -space-x-2" title={`Palpite de ${pickedBy.map((m) => m.name).join(', ')}`}>
            {pickedBy.map((m) => (
              <motion.span key={m.id} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 16 }}>
                <HostAvatar member={m} size={30} />
              </motion.span>
            ))}
          </span>
        )}

        {winner ? (
          <motion.span
            initial={{ scale: 1.8, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: -4 }}
            transition={{ type: 'spring', stiffness: 480, damping: 15 }}
            className="absolute top-2 right-2 flex items-center gap-1 rounded-md px-2 py-0.5 font-[family-name:var(--font-display)] text-[12px] font-bold tracking-wider text-black uppercase shadow-lg"
            style={{ background: GOLD }}
          >
            <Trophy className="size-3.5" aria-hidden /> Vencedor
          </motion.span>
        ) : (
          selected && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 600, damping: 18 }}
              className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-paper text-ink-950 shadow-lg"
            >
              <Check className="size-4" strokeWidth={3} aria-hidden />
            </motion.span>
          )
        )}

        <span className="absolute inset-x-0 bottom-0 block px-3 pb-2.5">
          <span className="block truncate text-[14px] leading-tight font-semibold text-white">{nominee.title}</span>
          {nominee.by && <span className="mt-0.5 block truncate text-[11px] text-white/60">{nominee.by}</span>}
          {share !== null && (
            <span className="mt-1.5 flex items-center gap-2">
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                <motion.span
                  className="block h-full rounded-full bg-white/80"
                  initial={false}
                  animate={{ width: `${Math.round(share * 100)}%` }}
                  transition={{ type: 'spring', stiffness: 200, damping: 26 }}
                />
              </span>
              <span className="w-8 text-right text-[10px] text-white/70 tabular-nums">{Math.round(share * 100)}%</span>
            </span>
          )}
        </span>
      </button>
    </motion.li>
  )
}

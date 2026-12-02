import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { getMember, type MemberId } from '@/data/members'
import { cn } from '@/lib/cn'
import { memberLists, SHELVES, withListChange } from '@/lib/lists'
import { useCanEdit } from '@/store/useEditorStore'
import { useJournalStore } from '@/store/useJournalStore'
import type { Game, Shelf } from '@/types'

interface ListControlsProps {
  game: Game
  member: MemberId
  /** Compact: heart + shelf menu (cards). Full: heart + segmented shelves (game page). */
  variant?: 'compact' | 'full'
  className?: string
}

/** One person's favourite + shelf for a game. Read-only for visitors. */
export function ListControls({ game, member, variant = 'compact', className }: ListControlsProps) {
  const canEdit = useCanEdit()
  const updateGame = useJournalStore((s) => s.updateGame)
  const lists = memberLists(game, member)
  const name = getMember(member)?.name ?? member
  const set = (change: { favorite?: boolean; shelf?: Shelf | undefined }) =>
    updateGame(game.id, { lists: withListChange(game.lists, member, change) })

  const heart = (
    <motion.button
      type="button"
      disabled={!canEdit}
      onClick={() => set({ favorite: !lists.favorite })}
      aria-pressed={!!lists.favorite}
      aria-label={lists.favorite ? `Tirar dos favoritos de ${name}` : `Favorito de ${name}`}
      title={lists.favorite ? `Favorito de ${name}` : canEdit ? `Favoritar para ${name}` : undefined}
      whileTap={canEdit ? { scale: 0.8 } : undefined}
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-full transition-colors',
        canEdit ? 'hover:bg-white/10' : 'cursor-default',
        !canEdit && !lists.favorite && 'hidden',
      )}
    >
      <motion.span key={String(lists.favorite)} initial={{ scale: lists.favorite ? 1.6 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }}>
        <Heart className={cn('size-4', lists.favorite ? 'fill-[#e0525a] text-[#e0525a]' : 'text-ink-400')} aria-hidden />
      </motion.span>
    </motion.button>
  )

  if (variant === 'compact') {
    return (
      <div className={cn('flex items-center gap-1', className)}>
        {heart}
        {canEdit ? (
          <select
            aria-label={`Estante de ${name} para ${game.title}`}
            value={lists.shelf ?? ''}
            onChange={(e) => set({ shelf: (e.target.value || undefined) as Shelf | undefined })}
            className="h-7 cursor-pointer rounded-full border border-white/10 bg-ink-900 px-2 text-[11px] text-ink-200 hover:border-white/25"
          >
            <option value="">Sem estante</option>
            {SHELVES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        ) : (
          lists.shelf && <span className="text-[11px] text-ink-400">{SHELVES.find((s) => s.id === lists.shelf)?.label}</span>
        )}
      </div>
    )
  }

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {heart}
      <div role="radiogroup" aria-label={`Estante de ${name}`} className="flex rounded-full border border-white/10 p-0.5">
        {SHELVES.map((s) => {
          const active = lists.shelf === s.id
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={!canEdit}
              onClick={() => set({ shelf: active ? undefined : s.id })}
              className={cn(
                'rounded-full px-2.5 py-1 text-[11px] transition-colors',
                active ? 'bg-paper text-ink-950' : 'text-ink-400',
                canEdit && !active && 'hover:text-ink-100',
                !canEdit && 'cursor-default',
              )}
            >
              {s.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

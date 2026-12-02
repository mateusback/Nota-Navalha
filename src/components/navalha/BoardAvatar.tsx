import { useDraggable } from '@dnd-kit/core'
import { AnimatePresence, motion } from 'framer-motion'
import type { KeyboardEvent } from 'react'
import type { Member, MemberId } from '@/data/members'
import { cn } from '@/lib/cn'
import { formatGrade, gradeToPosition, positionToGrade, stepGrade } from '@/lib/grade'
import { useJournalStore } from '@/store/useJournalStore'
import type { BoardPosition } from '@/types'
import { HostAvatar } from './HostAvatar'

/** Sticker size on the board: scales with the board, like in the posts. */
export const BOARD_STICKER = 'max(38px, 9.5cqw)'

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

interface BoardAvatarProps {
  gameId: string
  member: Member
  position: BoardPosition
  editable: boolean
  index: number
  /** True right after a drop: plays the "stamp" ripple. */
  justLanded: boolean
  onAnnounce: (message: string) => void
}

/** A host's grade on the board. Editors drag it or move it with the arrow keys. */
export function BoardAvatar({ gameId, member, position, editable, index, justLanded, onAnnounce }: BoardAvatarProps) {
  const setRating = useJournalStore((s) => s.setRating)
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: 'board:' + member.id,
    data: { member: member.id },
    disabled: !editable,
  })
  const grade = positionToGrade(position)
  const label = `${member.name}: nota ${formatGrade(grade)}`

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!editable) return
    const arrow = ARROWS[event.key]
    const id = member.id as MemberId
    if (arrow) {
      event.preventDefault()
      const next = event.shiftKey
        ? { x: position.x + arrow[0] * 0.02, y: position.y + arrow[1] * 0.02 }
        : gradeToPosition(stepGrade(grade, arrow[0], arrow[1]))
      setRating(gameId, id, next)
      onAnnounce(`${member.name}: nota ${formatGrade(positionToGrade(next))}`)
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      setRating(gameId, id, null)
      onAnnounce(`${member.name} tirou a nota`)
    }
  }

  return (
    <motion.div
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
      // Keyboard moves glide; drops land where the sticker was released.
      initial={false}
      animate={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
      transition={{ type: 'spring', stiffness: justLanded ? 2000 : 380, damping: justLanded ? 80 : 30 }}
    >
      {/* Ripple when a sticker is stamped on the board. */}
      <AnimatePresence>
        {justLanded && (
          <motion.span
            key={`${position.x}:${position.y}`}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 rounded-full border-2 border-white/80"
            style={{ width: BOARD_STICKER, height: BOARD_STICKER, x: '-50%', y: '-50%' }}
            initial={{ scale: 0.6, opacity: 0.9 }}
            animate={{ scale: 2.1, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
      </AnimatePresence>
      <button
        ref={setNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-roledescription={editable ? 'foto arrastável' : undefined}
        aria-label={editable ? `${label}. Setas movem, Delete tira a nota.` : label}
        title={label}
        onKeyDown={onKeyDown}
        className={cn(
          'group relative block rounded-full outline-offset-4',
          editable ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-default',
        )}
      >
        <motion.span
          key={justLanded ? `${position.x}:${position.y}` : 'still'}
          className="block"
          initial={justLanded ? { scale: 1.3, rotate: -8 } : { scale: 0, rotate: -25, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: isDragging ? 0.18 : 1 }}
          whileHover={editable ? { scale: 1.08, rotate: -4 } : { scale: 1.04 }}
          transition={{
            type: 'spring',
            stiffness: justLanded ? 700 : 420,
            damping: justLanded ? 14 : 16,
            delay: justLanded ? 0 : 0.15 + index * 0.08,
          }}
        >
          <HostAvatar member={member} size={BOARD_STICKER} />
        </motion.span>
        <span className="poster-tab pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded-sm text-[11px] whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          {member.name} · {formatGrade(grade)}
        </span>
      </button>
    </motion.div>
  )
}

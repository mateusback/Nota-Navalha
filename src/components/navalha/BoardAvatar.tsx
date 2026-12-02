import { useDraggable } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import type { KeyboardEvent } from 'react'
import type { Member, MemberId } from '@/data/members'
import { formatGrade, gradeToPosition, positionToGrade, stepGrade } from '@/lib/grade'
import { useJournalStore } from '@/store/useJournalStore'
import type { BoardPosition } from '@/types'
import { HostAvatar } from './HostAvatar'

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
  onAnnounce: (message: string) => void
}

/** A host's grade on the board. Editors drag it or move it with the arrow keys. */
export function BoardAvatar({ gameId, member, position, editable, onAnnounce }: BoardAvatarProps) {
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
    <div
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
    >
      <button
        ref={setNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-roledescription={editable ? 'foto arrastável' : undefined}
        aria-label={editable ? `${label}. Setas movem, Delete tira a nota.` : label}
        title={label}
        onKeyDown={onKeyDown}
        className={editable ? 'group block cursor-grab touch-manipulation rounded-full active:cursor-grabbing' : 'group block cursor-default rounded-full'}
      >
        {/* Re-keyed on every move: a small spring "settle" each time the sticker lands. */}
        <motion.span
          key={`${position.x}:${position.y}`}
          className="block"
          initial={{ scale: 1.12, opacity: 0 }}
          animate={{ scale: 1, opacity: isDragging ? 0.15 : 1 }}
          whileHover={editable ? { scale: 1.06, rotate: -3 } : undefined}
          transition={{ type: 'spring', stiffness: 520, damping: 17 }}
        >
          <HostAvatar member={member} />
        </motion.span>
        <span className="pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded-full bg-ink-950/80 px-2 py-0.5 text-[10px] font-medium whitespace-nowrap text-ink-100 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          {member.name} · {formatGrade(grade)}
        </span>
      </button>
    </div>
  )
}

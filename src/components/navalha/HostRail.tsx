import { useDraggable, useDroppable } from '@dnd-kit/core'
import { AnimatePresence, motion } from 'framer-motion'
import { LockKeyhole } from 'lucide-react'
import { MEMBERS, type Member } from '@/data/members'
import { RAIL_DROP_ID } from '@/hooks/useBoardDnd'
import { cn } from '@/lib/cn'
import { formatGrade, positionToGrade } from '@/lib/grade'
import { useUiStore } from '@/store/useUiStore'
import type { HostRatings } from '@/types'
import { HostAvatar } from './HostAvatar'

const RAIL_STICKER = 76

interface RailItemProps {
  member: Member
  index: number
  grade?: string
  draggable: boolean
}

function RailItem({ member, index, grade, draggable }: RailItemProps) {
  const placed = !!grade
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: 'rail:' + member.id,
    data: { member: member.id },
    disabled: !draggable || placed,
  })
  const canDrag = draggable && !placed

  return (
    <li className="flex flex-col items-center gap-1.5">
      <div className="relative flex items-center justify-center" style={{ width: RAIL_STICKER, height: RAIL_STICKER }}>
        {/* Empty slot: where the sticker goes back when its grade is removed. */}
        <span
          aria-hidden
          className={cn(
            'absolute inset-1.5 rounded-full border-2 border-dashed transition-colors duration-300',
            placed || isDragging ? 'border-white/20' : 'border-transparent',
          )}
        />
        <AnimatePresence initial={false}>
          {!placed && (
            <motion.button
              ref={setNodeRef}
              type="button"
              {...attributes}
              {...listeners}
              disabled={!canDrag}
              aria-label={canDrag ? `${member.name}: arraste para o gráfico` : `${member.name} ainda não deu nota`}
              className={cn(
                'relative rounded-full outline-offset-4',
                canDrag ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-default',
              )}
              initial={{ scale: 0, rotate: 20 }}
              animate={{ scale: 1, rotate: 0, opacity: isDragging ? 0 : 1 }}
              exit={{ scale: 0, opacity: 0, transition: { duration: 0.15 } }}
              whileHover={canDrag ? { scale: 1.1, rotate: -6 } : undefined}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
            >
              {/* Idle float, out of phase for each host. */}
              <motion.span
                className="block"
                animate={canDrag ? { y: [0, -5, 0], rotate: [0, index % 2 ? 2 : -2, 0] } : { y: 0 }}
                transition={{ duration: 3 + index * 0.45, repeat: Infinity, ease: 'easeInOut' }}
              >
                <HostAvatar member={member} size={RAIL_STICKER} muted={!draggable} />
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>
        {placed && (
          <motion.span
            key={grade}
            className="absolute font-[family-name:var(--font-display)] text-2xl font-semibold text-ink-100"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 20 }}
          >
            {grade}
          </motion.span>
        )}
      </div>
      <span className="text-center text-xs text-ink-300">{member.name}</span>
    </li>
  )
}

interface HostRailProps {
  ratings: HostRatings
  /** The visitor can move stickers (edit mode). */
  editable: boolean
  /** There is a game to grade. */
  hasGame: boolean
  dragging: boolean
}

/** The hosts waiting to grade. Also the drop zone that takes a grade back. */
export function HostRail({ ratings, editable, hasGame, dragging }: HostRailProps) {
  const { setNodeRef, isOver } = useDroppable({ id: RAIL_DROP_ID, disabled: !editable })
  const openEditMode = useUiStore((s) => s.setEditModeOpen)
  const draggable = editable && hasGame

  return (
    <aside
      ref={setNodeRef}
      aria-label="Apresentadores"
      className={cn(
        'surface relative overflow-hidden p-5 transition-[border-color,background-color] duration-300',
        dragging && 'border-dashed border-white/25',
        isOver && 'border-forest-300/60 bg-forest-950/60',
      )}
    >
      <p className="poster-tab -mx-5 -mt-5 mb-5 inline-block rounded-br-md text-sm">Apresentadores</p>
      <ul className="flex justify-around gap-3">
        {MEMBERS.map((member, index) => {
          const position = ratings[member.id]
          return (
            <RailItem
              key={member.id}
              member={member}
              index={index}
              draggable={draggable}
              grade={position ? formatGrade(positionToGrade(position)) : undefined}
            />
          )
        })}
      </ul>
      <div className="mt-5 text-center text-[12px] leading-snug text-ink-400">
        {!hasGame ? (
          'Adicione um jogo para dar nota.'
        ) : !editable ? (
          <button
            type="button"
            onClick={() => openEditMode(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-ink-200 transition-colors hover:border-white/30 hover:text-white"
          >
            <LockKeyhole className="size-3.5" aria-hidden /> Entrar no modo edição para arrastar
          </button>
        ) : dragging ? (
          'Solte aqui para tirar a nota'
        ) : (
          'Arraste a sua foto para o gráfico. Para mudar, arraste a foto que já está lá.'
        )}
      </div>
    </aside>
  )
}

import { useDraggable, useDroppable } from '@dnd-kit/core'
import { Lock } from 'lucide-react'
import { MEMBERS, type Member } from '@/data/members'
import { RAIL_DROP_ID } from '@/hooks/useBoardDnd'
import { cn } from '@/lib/cn'
import { formatGrade, positionToGrade } from '@/lib/grade'
import type { HostRatings } from '@/types'
import { HostAvatar } from './HostAvatar'

function RailItem({ member, placed, editable, grade }: { member: Member; placed: boolean; editable: boolean; grade?: string }) {
  // Placed avatars are dragged from the board; the rail copy is just a status.
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: 'rail:' + member.id,
    data: { member: member.id },
    disabled: !editable || placed,
  })
  const draggable = editable && !placed

  return (
    <li className="flex items-center gap-3 lg:flex-col lg:gap-1.5">
      <button
        ref={setNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        disabled={!draggable}
        aria-label={
          placed
            ? `${member.name} já deu nota ${grade}`
            : draggable
              ? `${member.name}: arraste para o gráfico`
              : `${member.name} ainda não deu nota`
        }
        className={cn(
          'rounded-full transition-transform duration-300',
          draggable ? 'cursor-grab touch-manipulation hover:-translate-y-0.5 hover:-rotate-3 active:cursor-grabbing' : 'cursor-default',
          isDragging && 'opacity-20',
        )}
      >
        <HostAvatar member={member} muted={placed} />
      </button>
      <span className="text-center text-xs leading-tight">
        <span className="block text-ink-200">{member.name}</span>
        <span className="block font-serif text-sm text-ink-400 tabular-nums">{grade ?? '—'}</span>
      </span>
    </li>
  )
}

interface HostRailProps {
  ratings: HostRatings
  editable: boolean
  dragging: boolean
}

/** The hosts waiting to grade. Also the drop zone that takes a grade back. */
export function HostRail({ ratings, editable, dragging }: HostRailProps) {
  const { setNodeRef, isOver } = useDroppable({ id: RAIL_DROP_ID, disabled: !editable })

  return (
    <aside
      ref={setNodeRef}
      aria-label="Apresentadores"
      className={cn(
        'surface flex flex-col gap-4 p-4 transition-[border-color,background-color] duration-300 lg:w-36 lg:items-center lg:py-6',
        dragging && 'border-dashed border-white/20',
        isOver && 'border-forest-300/50 bg-forest-950/50',
      )}
    >
      <p className="eyebrow text-[10px]">Apresentadores</p>
      <ul className="flex flex-wrap gap-5 lg:flex-col lg:gap-6">
        {MEMBERS.map((member) => {
          const position = ratings[member.id]
          return (
            <RailItem
              key={member.id}
              member={member}
              placed={!!position}
              editable={editable}
              grade={position ? formatGrade(positionToGrade(position)) : undefined}
            />
          )
        })}
      </ul>
      <p className="text-[11px] leading-snug text-ink-500 lg:text-center">
        {editable ? (
          dragging ? 'Solte aqui para tirar a nota' : 'Arraste uma foto para o gráfico'
        ) : (
          <span className="inline-flex items-center gap-1">
            <Lock className="size-3" aria-hidden /> Só no modo edição
          </span>
        )}
      </p>
    </aside>
  )
}

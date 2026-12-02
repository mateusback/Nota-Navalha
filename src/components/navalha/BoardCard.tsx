import { useDraggable } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { memo, type KeyboardEvent } from 'react'
import { BOARD_CARD } from '@/data/board'
import { formatGrade, gradeToPosition, positionToGrade, stepGrade } from '@/lib/grade'
import { useJournalStore } from '@/store/useJournalStore'
import { useUiStore } from '@/store/useUiStore'
import type { BoardPosition, Game } from '@/types'
import { GameChip } from './GameChip'

interface BoardCardProps {
  game: Game & { position: BoardPosition }
  index: number
  onAnnounce: (message: string) => void
}

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** A game placed on the board. Draggable by pointer/touch, movable by arrow keys. */
export const BoardCard = memo(function BoardCard({ game, index, onAnnounce }: BoardCardProps) {
  const setPosition = useJournalStore((s) => s.setPosition)
  const openDetails = useUiStore((s) => s.openDetails)
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: game.id,
    data: { title: game.title },
  })
  const grade = positionToGrade(game.position)

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const arrow = ARROWS[event.key]
    if (arrow) {
      event.preventDefault()
      const next = event.shiftKey
        ? { x: game.position.x + arrow[0] * 0.02, y: game.position.y + arrow[1] * 0.02 }
        : gradeToPosition(stepGrade(grade, arrow[0], arrow[1]))
      setPosition(game.id, next)
      onAnnounce(`${game.title}: nota ${formatGrade(positionToGrade(next))}`)
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      setPosition(game.id, null)
      onAnnounce(`${game.title} saiu do gráfico`)
    }
  }

  return (
    <div
      className="absolute"
      style={{
        left: `${game.position.x * 100}%`,
        top: `${game.position.y * 100}%`,
        transform: `translate(-50%, -${BOARD_CARD.coverHeight / 2}px)`,
        zIndex: isDragging ? 0 : 10,
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isDragging ? 0.2 : 1 }}
        transition={{ duration: 0.35, delay: isDragging ? 0 : Math.min(index, 20) * 0.025 }}
      >
        <button
          ref={setNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-roledescription="jogo arrastável"
          aria-label={`${game.title}, nota ${formatGrade(grade)}. Setas movem, Enter abre, Delete tira do gráfico.`}
          onClick={() => openDetails(game.id)}
          onKeyDown={onKeyDown}
          className="block cursor-grab touch-manipulation rounded-[10px] active:cursor-grabbing"
        >
          {/* Re-keyed on every move: a small spring "settle" each time the card lands. */}
          <motion.div
            key={`${game.position.x}:${game.position.y}`}
            initial={{ scale: 1.08 }}
            animate={{ scale: 1 }}
            whileHover={{ y: -2 }}
            transition={{ type: 'spring', stiffness: 520, damping: 17 }}
          >
            <GameChip game={game} />
          </motion.div>
        </button>
      </motion.div>
    </div>
  )
})

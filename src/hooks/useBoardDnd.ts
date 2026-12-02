import {
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useCallback, useState, type RefObject } from 'react'
import { BOARD_CARD } from '@/data/board'
import { clampPosition, formatGrade, positionToGrade } from '@/lib/grade'
import { useJournalStore } from '@/store/useJournalStore'

export const BOARD_DROP_ID = 'navalha-board'
export const TRAY_DROP_ID = 'navalha-tray'

/** Pointer first (precise), falling back to overlap when the pointer leaves every zone. */
const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  return hits.length ? hits : rectIntersection(args)
}

/**
 * Drag & drop for the Nota Navalha. The drop point is the centre of the card's
 * cover (its visual anchor), converted to a 0…1 position inside the board.
 */
export function useBoardDnd(boardRef: RefObject<HTMLElement | null>, onMoved?: (message: string) => void) {
  const setPosition = useJournalStore((s) => s.setPosition)
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    // A short press on touch screens, so a swipe still scrolls the board.
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 6 } }),
  )

  const onDragStart = useCallback((event: DragStartEvent) => setActiveId(String(event.active.id)), [])
  const onDragCancel = useCallback(() => setActiveId(null), [])

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveId(null)
      const id = String(active.id)
      const title = (active.data.current?.title as string | undefined) ?? 'Jogo'

      if (over?.id === TRAY_DROP_ID) {
        setPosition(id, null)
        onMoved?.(`${title} saiu do gráfico`)
        return
      }
      const rect = active.rect.current.translated
      const board = boardRef.current?.getBoundingClientRect()
      if (over?.id !== BOARD_DROP_ID || !rect || !board) return

      const position = clampPosition({
        x: (rect.left + rect.width / 2 - board.left) / board.width,
        y: (rect.top + BOARD_CARD.coverHeight / 2 - board.top) / board.height,
      })
      setPosition(id, position)
      onMoved?.(`${title}: nota ${formatGrade(positionToGrade(position))}`)
    },
    [boardRef, onMoved, setPosition],
  )

  return { sensors, collisionDetection, activeId, onDragStart, onDragEnd, onDragCancel }
}

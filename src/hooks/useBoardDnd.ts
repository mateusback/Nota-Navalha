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
import { getMember, type MemberId } from '@/data/members'
import { clampPosition, formatGrade, positionToGrade } from '@/lib/grade'
import { useJournalStore } from '@/store/useJournalStore'

export const BOARD_DROP_ID = 'navalha-board'
export const RAIL_DROP_ID = 'navalha-rail'

/** Pointer first (precise), falling back to overlap when the pointer leaves every zone. */
const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  return hits.length ? hits : rectIntersection(args)
}

/**
 * Drag & drop of the hosts' avatars on one game's board. The drop point is
 * the centre of the avatar, converted to a 0…1 position inside the board.
 */
export function useAvatarDnd(
  gameId: string,
  boardRef: RefObject<HTMLElement | null>,
  onMoved?: (message: string) => void,
) {
  const setRating = useJournalStore((s) => s.setRating)
  const [activeId, setActiveId] = useState<MemberId | null>(null)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    // A short press on touch screens, so a swipe still scrolls the page.
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 6 } }),
  )

  const onDragStart = useCallback(
    (event: DragStartEvent) => setActiveId((event.active.data.current?.member as MemberId | undefined) ?? null),
    [],
  )
  const onDragCancel = useCallback(() => setActiveId(null), [])

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveId(null)
      const member = active.data.current?.member as MemberId | undefined
      if (!member) return
      const name = getMember(member)?.name ?? member

      if (over?.id === RAIL_DROP_ID) {
        setRating(gameId, member, null)
        onMoved?.(`${name} tirou a nota`)
        return
      }
      const rect = active.rect.current.translated
      const board = boardRef.current?.getBoundingClientRect()
      if (over?.id !== BOARD_DROP_ID || !rect || !board) return

      const position = clampPosition({
        x: (rect.left + rect.width / 2 - board.left) / board.width,
        y: (rect.top + rect.height / 2 - board.top) / board.height,
      })
      setRating(gameId, member, position)
      onMoved?.(`${name}: nota ${formatGrade(positionToGrade(position))}`)
    },
    [boardRef, gameId, onMoved, setRating],
  )

  return { sensors, collisionDetection, activeId, onDragStart, onDragEnd, onDragCancel }
}

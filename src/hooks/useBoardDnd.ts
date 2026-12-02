import {
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useSensor,
  useSensors,
  type Modifier,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { getEventCoordinates } from '@dnd-kit/utilities'
import { useCallback, useRef, useState, type RefObject } from 'react'
import { getMember, type MemberId } from '@/data/members'
import { clampPosition, formatGrade, gradeToPosition, positionToGrade } from '@/lib/grade'
import { sfx, spotLevel } from '@/lib/sfx'
import { useJournalStore } from '@/store/useJournalStore'
import type { BoardPosition } from '@/types'

export const BOARD_DROP_ID = 'navalha-board'
export const RAIL_DROP_ID = 'navalha-rail'

/** Pointer first (precise), falling back to overlap when the pointer leaves every zone. */
const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  return hits.length ? hits : rectIntersection(args)
}

/** The dragged sticker is centred on the pointer, wherever it was grabbed. */
export const centerOnPointer: Modifier = ({ activatorEvent, draggingNodeRect, activeNodeRect, transform }) => {
  const start = activatorEvent && getEventCoordinates(activatorEvent)
  if (!start || !draggingNodeRect || !activeNodeRect) return transform
  return {
    ...transform,
    x: transform.x + start.x - activeNodeRect.left - draggingNodeRect.width / 2,
    y: transform.y + start.y - activeNodeRect.top - draggingNodeRect.height / 2,
  }
}

interface PointerEventLike {
  activatorEvent: Event
  delta: { x: number; y: number }
}

/** Where the pointer is, as a 0…1 board position (null when outside the board). */
function boardPosition({ activatorEvent, delta }: PointerEventLike, board: HTMLElement | null): BoardPosition | null {
  const start = getEventCoordinates(activatorEvent)
  const box = board?.getBoundingClientRect()
  if (!start || !box) return null
  const x = (start.x + delta.x - box.left) / box.width
  const y = (start.y + delta.y - box.top) / box.height
  return x < 0 || x > 1 || y < 0 || y > 1 ? null : { x, y }
}

/**
 * Drag & drop of the hosts' stickers on one game's board. The drop point is
 * the pointer (the sticker is centred on it); while dragging, `hover` follows
 * it so the board can light up the target cell.
 */
export function useAvatarDnd(
  gameId: string | undefined,
  boardRef: RefObject<HTMLElement | null>,
  onMoved?: (message: string) => void,
) {
  const setRating = useJournalStore((s) => s.setRating)
  const [activeId, setActiveId] = useState<MemberId | null>(null)
  const [hover, setHover] = useState<BoardPosition | null>(null)
  const [landed, setLanded] = useState<{ member: MemberId; at: number } | null>(null)
  const lastCell = useRef('')

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    // A short press on touch screens, so a swipe still scrolls the page.
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 6 } }),
  )

  const onDragStart = useCallback((event: DragStartEvent) => {
    const member = (event.active.data.current?.member as MemberId | undefined) ?? null
    setActiveId(member)
    lastCell.current = ''
    sfx.pick(member ?? undefined)
    navigator.vibrate?.(8)
  }, [])

  const onDragMove = useCallback(
    (event: DragMoveEvent) => {
      const position = boardPosition(event, boardRef.current)
      // Only re-render when the cell under the sticker changes.
      const cell = position ? formatGrade(positionToGrade(position)) : ''
      if (cell === lastCell.current) return
      lastCell.current = cell
      if (cell) {
        navigator.vibrate?.(4)
        if (position) sfx.tick(spotLevel(position))
      }
      setHover(position)
    },
    [boardRef],
  )

  const reset = useCallback(() => {
    setActiveId(null)
    setHover(null)
  }, [])

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      reset()
      const member = active.data.current?.member as MemberId | undefined
      if (!member || !gameId) return
      const name = getMember(member)?.name ?? member

      if (over?.id === RAIL_DROP_ID) {
        setRating(gameId, member, null)
        sfx.remove()
        onMoved?.(`${name} tirou a nota`)
        return
      }
      const position = over?.id === BOARD_DROP_ID ? boardPosition(event, boardRef.current) : null
      if (!position) return
      // Snaps to the centre of the cell: one grade, one tidy spot.
      const clamped = gradeToPosition(positionToGrade(clampPosition(position)))
      setRating(gameId, member, clamped)
      setLanded({ member, at: Date.now() })
      sfx.stamp(member, spotLevel(clamped))
      onMoved?.(`${name}: nota ${formatGrade(positionToGrade(clamped))}`)
    },
    [boardRef, gameId, onMoved, reset, setRating],
  )

  return { sensors, collisionDetection, activeId, hover, landed, onDragStart, onDragMove, onDragEnd, onDragCancel: reset }
}

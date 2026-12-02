import { DndContext, DragOverlay, useDroppable } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { forwardRef, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { BOARD_DROP_ID, useBoardDnd } from '@/hooks/useBoardDnd'
import { useBoardZoom } from '@/hooks/useBoardZoom'
import { cn } from '@/lib/cn'
import type { BoardPosition, Game } from '@/types'
import { BoardCard } from './BoardCard'
import { BoardGrid } from './BoardGrid'
import { GameChip } from './GameChip'
import { UnplacedTray } from './UnplacedTray'
import { ZoomControls } from './ZoomControls'

type PlacedGame = Game & { position: BoardPosition }

const isPlaced = (g: Game): g is PlacedGame => g.position !== null

const SCREEN_READER_INSTRUCTIONS = {
  draggable:
    'Com o mouse ou toque, arraste o jogo pelo gráfico. Pelo teclado, use as setas para mudar a nota, Shift + setas para ajuste fino e Enter para abrir.',
}

const BoardSurface = forwardRef<HTMLDivElement, { zoom: number; children: ReactNode }>(function BoardSurface(
  { zoom, children },
  ref,
) {
  const { setNodeRef, isOver } = useDroppable({ id: BOARD_DROP_ID })
  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      setNodeRef(node)
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref, setNodeRef],
  )

  return (
    <div
      ref={setRefs}
      role="region"
      aria-label="Gráfico Nota Navalha: qualidade no eixo vertical, interesse no horizontal"
      className={cn(
        'grain relative mx-auto aspect-square rounded-[6px] border bg-ink-900 transition-colors duration-300',
        isOver ? 'border-white/25' : 'border-white/10',
      )}
      style={{
        width: `calc(${zoom} * min(100%, 860px, 100dvh - 200px))`,
        minWidth: `${560 * zoom}px`,
        boxShadow: '0 0 0 6px var(--color-ink-850), var(--shadow-lift)',
      }}
    >
      {children}
    </div>
  )
})

interface NavalhaBoardProps {
  games: Game[]
  /** Games that may be placed (already filtered by the page). */
  unplaced: Game[]
}

export function NavalhaBoard({ games, unplaced }: NavalhaBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [announcement, setAnnouncement] = useState('')
  const dnd = useBoardDnd(boardRef, setAnnouncement)
  const zoom = useBoardZoom(scrollRef)

  // Most recently edited on top, so the card you just dropped is never hidden.
  const placed = useMemo(
    () => games.filter(isPlaced).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt)),
    [games],
  )
  const active = dnd.activeId ? games.find((g) => g.id === dnd.activeId) : undefined

  return (
    <DndContext
      sensors={dnd.sensors}
      collisionDetection={dnd.collisionDetection}
      onDragStart={dnd.onDragStart}
      onDragEnd={dnd.onDragEnd}
      onDragCancel={dnd.onDragCancel}
      accessibility={{ screenReaderInstructions: SCREEN_READER_INSTRUCTIONS }}
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-[13px] text-ink-500">
          <span className="text-ink-200 tabular-nums">{placed.length}</span> no gráfico
          <span className="hidden sm:inline"> · arraste para dar nota · Ctrl + scroll para zoom</span>
        </p>
        <ZoomControls
          zoom={zoom.zoom}
          onZoomIn={zoom.zoomIn}
          onZoomOut={zoom.zoomOut}
          onReset={zoom.reset}
          canZoomIn={zoom.canZoomIn}
          canZoomOut={zoom.canZoomOut}
        />
      </div>

      <div
        ref={scrollRef}
        className="-mx-5 overflow-auto px-10 py-12 sm:mx-0 sm:rounded-[var(--radius-card)] sm:border sm:border-white/[0.04] sm:bg-ink-950 sm:px-14"
        style={{ touchAction: 'pan-x pan-y' }}
      >
        <BoardSurface ref={boardRef} zoom={zoom.zoom}>
          <BoardGrid />
          {placed.map((game, index) => (
            <BoardCard key={game.id} game={game} index={index} onAnnounce={setAnnouncement} />
          ))}
        </BoardSurface>
      </div>

      <div className="mt-6">
        <UnplacedTray games={unplaced} dragging={!!active} />
      </div>

      <DragOverlay dropAnimation={null} zIndex={60}>
        {active && (
          <motion.div
            initial={{ scale: 1, rotate: 0 }}
            animate={{ scale: 1.08, rotate: -2 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            className="cursor-grabbing"
          >
            <GameChip game={active} lifted />
          </motion.div>
        )}
      </DragOverlay>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </DndContext>
  )
}

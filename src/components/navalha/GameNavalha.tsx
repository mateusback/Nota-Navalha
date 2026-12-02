import { DndContext, DragOverlay, useDroppable } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { Percent } from 'lucide-react'
import { useRef, useState } from 'react'
import { GradePicker } from '@/components/game/GradePicker'
import { Button } from '@/components/ui'
import { getMember, MEMBERS } from '@/data/members'
import { BOARD_DROP_ID, useAvatarDnd } from '@/hooks/useBoardDnd'
import { cellCenter, useVotes } from '@/hooks/useVotes'
import { cn } from '@/lib/cn'
import { formatGrade, gradeToPosition, positionToGrade } from '@/lib/grade'
import { mergeRefs } from '@/lib/refs'
import { useCanEdit } from '@/store/useEditorStore'
import type { BoardPosition, Game } from '@/types'
import { BoardAvatar } from './BoardAvatar'
import { BoardSurface } from './BoardSurface'
import { BoardViewport } from './BoardViewport'
import { HostAvatar } from './HostAvatar'
import { HostRail } from './HostRail'
import { VoteLayer } from './VoteLayer'

const SCREEN_READER_INSTRUCTIONS = {
  draggable:
    'Arraste a foto pelo gráfico com o mouse ou o dedo. Pelo teclado, use as setas para mudar a nota e Shift + setas para ajuste fino.',
}

function DroppableBoard({
  boardRef,
  zoom,
  onPointClick,
  children,
}: {
  boardRef: React.RefObject<HTMLDivElement | null>
  zoom: number
  onPointClick: (p: BoardPosition) => void
  children: React.ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({ id: BOARD_DROP_ID })
  return (
    <BoardSurface
      ref={mergeRefs(boardRef, setNodeRef)}
      zoom={zoom}
      highlighted={isOver}
      onPointClick={onPointClick}
      label="Nota Navalha deste jogo: qualidade no eixo vertical, interesse no horizontal. Clique para votar."
    >
      {children}
    </BoardSurface>
  )
}

/** One game's board: the hosts' stickers plus the public vote, as in the Falha posts. */
export function GameNavalha({ game }: { game: Game }) {
  const boardRef = useRef<HTMLDivElement>(null)
  const editable = useCanEdit()
  const [announcement, setAnnouncement] = useState('')
  const [showPercent, setShowPercent] = useState(false)
  const dnd = useAvatarDnd(game.id, boardRef, setAnnouncement)
  const { summary, top, vote } = useVotes(game.id)
  const active = dnd.activeId ? getMember(dnd.activeId) : undefined

  const publicGrade = top ? formatGrade(positionToGrade(cellCenter(top.row, top.col))) : null

  return (
    <DndContext
      sensors={dnd.sensors}
      collisionDetection={dnd.collisionDetection}
      onDragStart={dnd.onDragStart}
      onDragEnd={dnd.onDragEnd}
      onDragCancel={dnd.onDragCancel}
      accessibility={{ screenReaderInstructions: SCREEN_READER_INSTRUCTIONS }}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <BoardViewport
            toolbar={
              <>
                <button
                  type="button"
                  aria-pressed={showPercent}
                  onClick={() => setShowPercent((v) => !v)}
                  disabled={!summary.total}
                  title="Mostrar a porcentagem de votos por casa"
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors disabled:opacity-40',
                    showPercent ? 'border-paper bg-paper text-ink-950' : 'border-white/10 text-ink-300 hover:text-ink-100',
                  )}
                >
                  <Percent className="size-3.5" aria-hidden /> Votos
                </button>
                <p className="text-[13px] text-ink-500">
                  {summary.total ? (
                    <>
                      Público: <span className="font-serif text-base text-ink-100">{publicGrade}</span> ·{' '}
                      <span className="tabular-nums">{summary.total}</span> {summary.total === 1 ? 'voto' : 'votos'}
                    </>
                  ) : (
                    'Nenhum voto do público ainda'
                  )}
                </p>
              </>
            }
          >
            {(zoom) => (
              <DroppableBoard boardRef={boardRef} zoom={zoom} onPointClick={(p) => void vote(p)}>
                <VoteLayer summary={summary} top={top} showPercent={showPercent} />
                {MEMBERS.map((member) => {
                  const position = game.ratings[member.id]
                  return position ? (
                    <BoardAvatar
                      key={member.id}
                      gameId={game.id}
                      member={member}
                      position={position}
                      editable={editable}
                      onAnnounce={setAnnouncement}
                    />
                  ) : null
                })}
              </DroppableBoard>
            )}
          </BoardViewport>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-ink-400">
              {summary.mine
                ? `Seu voto: ${formatGrade(positionToGrade(summary.mine))}. Clique em outro lugar para mudar.`
                : 'Clique em um lugar do gráfico para deixar seu voto também.'}
            </p>
            {summary.mine && (
              <Button size="sm" variant="ghost" onClick={() => void vote(null)}>
                Remover meu voto
              </Button>
            )}
          </div>

          <details className="group mt-3 rounded-xl border border-white/[0.06] px-4 py-3">
            <summary className="cursor-pointer text-[13px] text-ink-400 marker:text-ink-600 hover:text-ink-100">
              Votar pelo teclado
            </summary>
            <div className="mt-4">
              <GradePicker
                value={summary.mine ? positionToGrade(summary.mine) : null}
                onChange={(grade) => void vote(grade ? gradeToPosition(grade) : null)}
                removeLabel="Remover meu voto"
              />
            </div>
          </details>
        </div>

        <div className="lg:sticky lg:top-24 lg:pt-12">
          <HostRail ratings={game.ratings} editable={editable} dragging={!!active} />
        </div>
      </div>

      <DragOverlay dropAnimation={null} zIndex={60}>
        {active && (
          <motion.div
            initial={{ scale: 1, rotate: 0 }}
            animate={{ scale: 1.12, rotate: -4 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            className="cursor-grabbing"
          >
            <HostAvatar member={active} lifted />
          </motion.div>
        )}
      </DragOverlay>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </DndContext>
  )
}

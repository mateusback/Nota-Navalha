import { DndContext, DragOverlay, useDroppable } from '@dnd-kit/core'
import { ArrowUpRight, ImageDown, Percent } from 'lucide-react'
import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router'
import { GradeMark } from '@/components/game/GradeMark'
import { GradePicker } from '@/components/game/GradePicker'
import { HostGrades } from '@/components/game/HostGrades'
import { Button } from '@/components/ui'
import { getMember, MEMBERS } from '@/data/members'
import { BOARD_DROP_ID, centerOnPointer, useAvatarDnd } from '@/hooks/useBoardDnd'
import { cellCenter, useVotes } from '@/hooks/useVotes'
import { cn } from '@/lib/cn'
import { formatGrade, gradeToPosition, positionToGrade } from '@/lib/grade'
import { mergeRefs } from '@/lib/refs'
import { getGrade } from '@/lib/stats'
import { layoutStickers } from '@/lib/stickers'
import { useCanEdit } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'
import type { BoardPosition, Game } from '@/types'
import { BoardAvatar } from './BoardAvatar'
import { BoardSurface } from './BoardSurface'
import { DragSticker } from './DragSticker'
import { DropPreview } from './DropPreview'
import { HostRail } from './HostRail'
import { NavalhaPoster } from './NavalhaPoster'
import { SoundToggle } from './SoundToggle'
import { VoteLayer } from './VoteLayer'

const SCREEN_READER_INSTRUCTIONS = {
  draggable:
    'Arraste a foto pelo gráfico com o mouse ou o dedo; ela encaixa no centro da casa. Pelo teclado, use as setas para mudar a nota.',
}

function DroppableBoard({
  boardRef,
  onPointClick,
  children,
}: {
  boardRef: RefObject<HTMLDivElement | null>
  onPointClick?: (p: BoardPosition) => void
  children: ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({ id: BOARD_DROP_ID })
  return (
    <BoardSurface
      ref={mergeRefs(boardRef, setNodeRef)}
      zoom={1}
      maxWidth="100%"
      highlighted={isOver}
      onPointClick={onPointClick}
      label="Nota Navalha deste jogo: qualidade no eixo vertical, interesse no horizontal. Clique para votar."
    >
      {children}
    </BoardSurface>
  )
}

/** Average + each host's grade + share, next to the board. */
function Summary({ game }: { game: Game }) {
  const openShare = useUiStore((s) => s.openShare)
  const grade = getGrade(game)
  return (
    <section aria-label="Notas" className="surface p-5">
      <p className="eyebrow">Média dos apresentadores</p>
      <GradeMark grade={grade} size="xl" className="mt-2 block" />
      <HostGrades game={game} className="mt-5 border-t border-white/[0.06] pt-5" />
      <div className="mt-5 flex flex-wrap gap-2">
        <Button size="sm" icon={<ImageDown />} onClick={() => openShare(game.id)}>
          Gerar imagem
        </Button>
        <Link
          to={`/jogo/${game.id}`}
          className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] text-ink-300 hover:text-ink-100"
        >
          Página do jogo <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </section>
  )
}

/** One game's Nota Navalha post: the hosts' stickers, the public vote, and the rail of hosts to drag from. */
export function GameNavalha({ game }: { game?: Game }) {
  const boardRef = useRef<HTMLDivElement>(null)
  const canEdit = useCanEdit()
  const [announcement, setAnnouncement] = useState('')
  const [showPercent, setShowPercent] = useState(false)
  const dnd = useAvatarDnd(game?.id, boardRef, setAnnouncement)
  const { summary, top, vote } = useVotes(game?.id)
  const active = dnd.activeId ? getMember(dnd.activeId) : undefined
  const ratings = game?.ratings ?? {}

  // The sticker in the hand keeps the size it has on the board.
  const boardWidth = boardRef.current?.offsetWidth ?? 640
  const handSize = Math.max(38, boardWidth * 0.095)
  const hoverGrade = dnd.hover ? formatGrade(positionToGrade(dnd.hover)) : null
  const publicGrade = top ? formatGrade(positionToGrade(cellCenter(top.row, top.col))) : null
  const placements = game ? layoutStickers(ratings, top ? cellCenter(top.row, top.col) : null) : []
  const recentlyLanded = dnd.landed && Date.now() - dnd.landed.at < 1200 ? dnd.landed.member : null

  return (
    <DndContext
      sensors={dnd.sensors}
      collisionDetection={dnd.collisionDetection}
      onDragStart={dnd.onDragStart}
      onDragMove={dnd.onDragMove}
      onDragEnd={dnd.onDragEnd}
      onDragCancel={dnd.onDragCancel}
      accessibility={{ screenReaderInstructions: SCREEN_READER_INSTRUCTIONS }}
    >
      {/* Phones: hosts first (drag down onto the board), then the board, then the grades. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_1fr] lg:gap-x-8">
        <div className="lg:col-start-2 lg:row-start-1 lg:pt-12">
          <HostRail ratings={ratings} editable={canEdit} hasGame={!!game} dragging={!!active} />
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {game && (
            <div className="mb-4 flex flex-wrap items-center gap-3">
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
              <SoundToggle />
              <p className="text-[13px] text-ink-500">
                {summary.total ? (
                  <>
                    Público: <span className="font-[family-name:var(--font-display)] text-base font-semibold text-ink-100">{publicGrade}</span>{' '}
                    · <span className="tabular-nums">{summary.total}</span> {summary.total === 1 ? 'voto' : 'votos'}
                  </>
                ) : (
                  'Nenhum voto do público ainda'
                )}
              </p>
            </div>
          )}

          <NavalhaPoster game={game}>
            <DroppableBoard boardRef={boardRef} onPointClick={game ? (p) => void vote(p) : undefined}>
              <VoteLayer summary={summary} top={top} placement={placements.find((p) => p.member === 'public') ?? null} showPercent={showPercent} />
              <DropPreview hover={dnd.hover} />
              {game &&
                placements.map((placed) => {
                  const member = placed.member === 'public' ? undefined : getMember(placed.member)
                  return member ? (
                    <BoardAvatar
                      key={member.id}
                      gameId={game.id}
                      member={member}
                      position={placed.position}
                      display={placed.display}
                      scale={placed.scale}
                      editable={canEdit}
                      index={MEMBERS.indexOf(member as (typeof MEMBERS)[number])}
                      justLanded={recentlyLanded === member.id}
                      onAnnounce={setAnnouncement}
                    />
                  ) : null
                })}
            </DroppableBoard>
          </NavalhaPoster>

          {game && (
            <>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13px] text-ink-400">
                  {summary.mine
                    ? `Seu voto: ${formatGrade(positionToGrade(summary.mine))}. Clique em outro lugar para mudar.`
                    : 'Clique em um lugar do gráfico para deixar seu voto também!'}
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
            </>
          )}
        </div>

        {game && (
          <div className="lg:col-start-2 lg:row-start-2">
            <Summary game={game} />
          </div>
        )}
      </div>

      <DragOverlay dropAnimation={null} zIndex={60} modifiers={[centerOnPointer]}>
        {active && <DragSticker member={active} size={handSize} grade={hoverGrade} />}
      </DragOverlay>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </DndContext>
  )
}


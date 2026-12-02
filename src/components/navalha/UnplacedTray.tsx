import { useDraggable, useDroppable } from '@dnd-kit/core'
import { AnimatePresence, motion } from 'framer-motion'
import { TRAY_DROP_ID } from '@/hooks/useBoardDnd'
import { cn } from '@/lib/cn'
import { useUiStore } from '@/store/useUiStore'
import type { Game } from '@/types'
import { GameChip } from './GameChip'

function TrayItem({ game }: { game: Game }) {
  const openDetails = useUiStore((s) => s.openDetails)
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: game.id, data: { title: game.title } })
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: isDragging ? 0.25 : 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
    >
      <button
        ref={setNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`${game.title}, sem nota. Arraste para o gráfico ou pressione Enter para dar nota.`}
        onClick={() => openDetails(game.id)}
        className="block cursor-grab touch-manipulation rounded-[10px] transition-transform duration-300 hover:-translate-y-0.5 active:cursor-grabbing"
      >
        <GameChip game={game} />
      </button>
    </motion.li>
  )
}

interface UnplacedTrayProps {
  games: Game[]
  dragging: boolean
}

/** Games without a Nota Navalha yet. Also a drop zone to take a game off the board. */
export function UnplacedTray({ games, dragging }: UnplacedTrayProps) {
  const { setNodeRef, isOver } = useDroppable({ id: TRAY_DROP_ID })

  return (
    <section
      ref={setNodeRef}
      aria-labelledby="tray-title"
      className={cn(
        'surface p-5 transition-[border-color,background-color] duration-300',
        dragging && 'border-dashed border-white/15',
        isOver && 'border-forest-300/50 bg-forest-950/40',
      )}
    >
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="tray-title" className="font-sans text-sm font-medium text-ink-100">
          Sem nota <span className="ml-1 text-ink-500 tabular-nums">{games.length}</span>
        </h2>
        <p className="text-xs text-ink-500">{dragging ? 'Solte aqui para tirar do gráfico' : 'Arraste para o gráfico'}</p>
      </div>
      {games.length ? (
        <ul className="flex flex-wrap gap-3">
          <AnimatePresence initial={false}>
            {games.map((game) => (
              <TrayItem key={game.id} game={game} />
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <p className="py-4 text-sm text-ink-500">Todos os jogos jogados já estão no gráfico.</p>
      )}
    </section>
  )
}

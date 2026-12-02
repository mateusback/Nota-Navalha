import { forwardRef, type HTMLAttributes } from 'react'
import { Cover } from '@/components/ui'
import { BOARD_CARD } from '@/data/board'
import { cn } from '@/lib/cn'
import type { Game } from '@/types'

interface GameChipProps extends HTMLAttributes<HTMLDivElement> {
  game: Game
  lifted?: boolean
}

/** The small cover + name card shown on the board, in the tray and while dragging. */
export const GameChip = forwardRef<HTMLDivElement, GameChipProps>(function GameChip(
  { game, lifted, className, ...props },
  ref,
) {
  return (
    <div ref={ref} className={cn('group/chip select-none', className)} style={{ width: BOARD_CARD.width }} {...props}>
      <div
        className={cn(
          'overflow-hidden rounded-[9px] border bg-ink-800 transition-[box-shadow,border-color] duration-300',
          lifted
            ? 'border-paper/60 shadow-[0_22px_40px_-12px_rgb(0_0_0/0.9)]'
            : 'border-white/15 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.8)] group-hover/chip:border-white/40',
        )}
        style={{ height: BOARD_CARD.coverHeight }}
      >
        <Cover src={game.coverUrl} title={game.title} width={420} decorative className="size-full" />
      </div>
      <p className="mt-1 truncate px-0.5 text-center text-[10.5px] leading-tight font-medium text-ink-200 [text-shadow:0_1px_6px_rgb(0_0_0/0.9)]">
        {game.title}
      </p>
    </div>
  )
})

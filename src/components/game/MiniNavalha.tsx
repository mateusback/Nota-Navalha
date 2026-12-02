import { BOARD_SIZE } from '@/data/board'
import { cn } from '@/lib/cn'
import { formatGrade, positionToGrade } from '@/lib/grade'
import type { BoardPosition } from '@/types'

interface MiniNavalhaProps {
  position: BoardPosition | null
  className?: string
}

/** Small, static rendition of the board used to show where a game sits. */
export function MiniNavalha({ position, className }: MiniNavalhaProps) {
  const cells = Array.from({ length: BOARD_SIZE - 1 }, (_, i) => (i + 1) * 10)
  const label = position ? `Posição na Nota Navalha: ${formatGrade(positionToGrade(position))}` : 'Fora da Nota Navalha'

  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} className={cn('aspect-square w-full', className)}>
      <rect x="0.5" y="0.5" width="99" height="99" rx="3" className="fill-ink-900 stroke-white/10" strokeWidth="0.6" />
      {cells.map((v) => (
        <g key={v} className="stroke-white/[0.05]" strokeWidth="0.4">
          <line x1={v} y1="1" x2={v} y2="99" />
          <line x1="1" y1={v} x2="99" y2={v} />
        </g>
      ))}
      <line x1="50" y1="1" x2="50" y2="99" className="stroke-ink-400" strokeWidth="0.6" />
      <line x1="1" y1="50" x2="99" y2="50" className="stroke-ink-400" strokeWidth="0.6" />
      {position && (
        <g>
          <circle cx={position.x * 100} cy={position.y * 100} r="7" className="fill-forest-300/15" />
          <circle cx={position.x * 100} cy={position.y * 100} r="2.6" className="fill-paper" />
        </g>
      )}
    </svg>
  )
}

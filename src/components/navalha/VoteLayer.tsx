import { AnimatePresence, motion } from 'framer-motion'
import { BOARD_SIZE } from '@/data/board'
import { cellCenter, type TopCell } from '@/hooks/useVotes'
import { formatGrade, positionToGrade } from '@/lib/grade'
import type { VoteSummary } from '@/types'

const pct = (share: number) => `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`

interface VoteLayerProps {
  summary: VoteSummary
  top: TopCell | null
  showPercent: boolean
}

/** The public's opinion on the board: "?" on the most voted cell, % map, your own vote. */
export function VoteLayer({ summary, top, showPercent }: VoteLayerProps) {
  const size = 100 / BOARD_SIZE
  const maxCount = Math.max(1, ...summary.cells.map((c) => c.count))

  return (
    <>
      <AnimatePresence>
        {showPercent &&
          summary.cells.map((cell) => (
            <motion.div
              key={`${cell.row}:${cell.col}`}
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute flex items-center justify-center text-[11px] font-medium text-ink-100 tabular-nums"
              style={{
                left: `${cell.col * size}%`,
                top: `${cell.row * size}%`,
                width: `${size}%`,
                height: `${size}%`,
                backgroundColor: `rgb(59 132 103 / ${0.12 + (cell.count / maxCount) * 0.45})`,
              }}
            >
              {pct(cell.count / summary.total)}
            </motion.div>
          ))}
      </AnimatePresence>

      {top && (
        <motion.div
          key={`${top.row}:${top.col}`}
          className="pointer-events-none absolute z-[5] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
          style={{ left: `${cellCenter(top.row, top.col).x * 100}%`, top: `${cellCenter(top.row, top.col).y * 100}%` }}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 20 }}
          role="img"
          aria-label={`Voto do público: ${formatGrade(positionToGrade(cellCenter(top.row, top.col)))}, ${pct(top.share)} de ${summary.total} votos`}
        >
          <span className="flex size-[46px] items-center justify-center rounded-full border-[3px] border-paper bg-forest-900 font-serif text-2xl text-paper shadow-[0_6px_14px_-4px_rgb(0_0_0/0.8)]">
            ?
          </span>
          <span className="mt-1 rounded-full bg-ink-950/80 px-1.5 text-[10px] font-medium text-ink-200 tabular-nums">
            {pct(top.share)}
          </span>
        </motion.div>
      )}

      {summary.mine && (
        <motion.span
          key={`${summary.mine.x}:${summary.mine.y}`}
          aria-hidden
          className="pointer-events-none absolute z-[4] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper bg-forest-300"
          style={{ left: `${summary.mine.x * 100}%`, top: `${summary.mine.y * 100}%` }}
          initial={{ scale: 2.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        />
      )}
    </>
  )
}

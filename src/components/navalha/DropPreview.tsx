import { AnimatePresence, motion } from 'framer-motion'
import { BOARD_SIZE } from '@/data/board'
import type { BoardPosition } from '@/types'

const CELL = 100 / BOARD_SIZE
const glide = { type: 'spring', stiffness: 600, damping: 40 } as const

/** While a sticker is dragged: the row and column it would land on light up, and the target cell glows. */
export function DropPreview({ hover }: { hover: BoardPosition | null }) {
  const col = hover ? Math.min(BOARD_SIZE - 1, Math.floor(hover.x * BOARD_SIZE)) : 0
  const row = hover ? Math.min(BOARD_SIZE - 1, Math.floor(hover.y * BOARD_SIZE)) : 0

  return (
    <AnimatePresence>
      {hover && (
        <motion.div
          key="preview"
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[3]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
        >
          {/* Row and column bands */}
          <motion.div
            className="absolute inset-x-0 bg-white/[0.05]"
            style={{ height: `${CELL}%` }}
            animate={{ top: `${row * CELL}%` }}
            transition={glide}
          />
          <motion.div
            className="absolute inset-y-0 bg-white/[0.05]"
            style={{ width: `${CELL}%` }}
            animate={{ left: `${col * CELL}%` }}
            transition={glide}
          />
          {/* Target cell */}
          <motion.div
            className="absolute bg-forest-300/25 shadow-[inset_0_0_0_2px_rgb(255_255_255/0.9),0_0_28px_4px_rgb(146_194_170/0.35)]"
            style={{ width: `${CELL}%`, height: `${CELL}%` }}
            animate={{ left: `${col * CELL}%`, top: `${row * CELL}%` }}
            transition={glide}
          />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

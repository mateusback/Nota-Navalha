import { useDndMonitor } from '@dnd-kit/core'
import { AnimatePresence, motion, useSpring } from 'framer-motion'
import { useRef } from 'react'
import type { Member } from '@/data/members'
import { HostAvatar } from './HostAvatar'

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

interface DragStickerProps {
  member: Member
  /** Size of the sticker as it sits on the board, so it does not jump on pick-up. */
  size: string | number
  /** Grade of the cell under the sticker, e.g. "B8"; null outside the board. */
  grade: string | null
}

/**
 * The sticker in the hand: lifts, swings with the pointer's speed like a
 * piece of paper, and carries a live grade tag.
 */
export function DragSticker({ member, size, grade }: DragStickerProps) {
  const rotate = useSpring(0, { stiffness: 260, damping: 14, mass: 0.6 })
  const last = useRef<{ x: number; t: number } | null>(null)
  const settle = useRef<number>(0)

  useDndMonitor({
    onDragMove({ delta }) {
      const now = performance.now()
      if (last.current) {
        const dt = Math.max(8, now - last.current.t)
        const velocity = (delta.x - last.current.x) / dt // px per ms
        rotate.set(clamp(velocity * 14, -24, 24))
      }
      last.current = { x: delta.x, t: now }
      window.clearTimeout(settle.current)
      settle.current = window.setTimeout(() => rotate.set(0), 90)
    },
  })

  return (
    <motion.div
      className="relative cursor-grabbing"
      style={{ rotate }}
      initial={{ scale: 1 }}
      animate={{ scale: 1.22 }}
      transition={{ type: 'spring', stiffness: 520, damping: 22 }}
    >
      <HostAvatar member={member} size={size} lifted />
      <AnimatePresence mode="popLayout">
        {grade && (
          <motion.span
            key={grade}
            className="poster-tab absolute -right-3 -bottom-2 rounded-sm text-sm shadow-[0_6px_14px_-4px_rgb(0_0_0/0.8)]"
            initial={{ scale: 0.4, opacity: 0, y: 6 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 700, damping: 24 }}
          >
            {grade}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

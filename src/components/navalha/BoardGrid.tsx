import { memo } from 'react'
import { BOARD_AXES, BOARD_SIZE } from '@/data/board'
import { QUALITY_LETTERS } from '@/types'

const STEPS = Array.from({ length: BOARD_SIZE }, (_, i) => i)
const pct = (i: number) => `${(i + 0.5) * (100 / BOARD_SIZE)}%`

function EdgeLabel({ children, className }: { children: string; className: string }) {
  return (
    <span
      aria-hidden
      className={`absolute z-[1] rounded-md border border-white/10 bg-ink-850 px-2.5 py-1 text-[10px] font-semibold tracking-[0.24em] text-ink-200 uppercase ${className}`}
    >
      {children}
    </span>
  )
}

/** Static decoration of the board: grid, axes, scale markers and edge labels. */
export const BoardGrid = memo(function BoardGrid() {
  return (
    <>
      {/* Brand watermark + cell grid */}
      <div aria-hidden className="wordmark-pattern pointer-events-none absolute inset-0 rounded-[inherit] opacity-[0.025]" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgb(255 255 255 / 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.045) 1px, transparent 1px)',
          backgroundSize: `${100 / BOARD_SIZE}% ${100 / BOARD_SIZE}%`,
        }}
      />
      {/* Axes */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-ink-300/70" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-ink-300/70" />

      {/* Quality: letters along the vertical axis */}
      {STEPS.map((i) => (
        <span
          key={`q${i}`}
          aria-hidden
          className="pointer-events-none absolute flex size-[18px] -translate-y-1/2 items-center justify-center rounded-full border border-ink-300/60 text-[9.5px] font-semibold text-ink-200"
          style={{ top: pct(i), left: i < BOARD_SIZE / 2 ? 'calc(50% + 8px)' : 'calc(50% - 26px)' }}
        >
          {QUALITY_LETTERS[i]}
        </span>
      ))}
      {/* Interest: numbers along the horizontal axis */}
      {STEPS.map((i) => (
        <span
          key={`i${i}`}
          aria-hidden
          className="pointer-events-none absolute flex h-[17px] min-w-[17px] -translate-x-1/2 items-center justify-center rounded-[3px] border border-ink-300/60 px-0.5 text-[9.5px] font-semibold text-ink-200 tabular-nums"
          style={{ left: pct(i), top: i < BOARD_SIZE / 2 ? 'calc(50% - 26px)' : 'calc(50% + 9px)' }}
        >
          {i + 1}
        </span>
      ))}

      <EdgeLabel className="top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">{BOARD_AXES.top}</EdgeLabel>
      <EdgeLabel className="bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">{BOARD_AXES.bottom}</EdgeLabel>
      <EdgeLabel className="top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 -rotate-90 origin-center">
        {BOARD_AXES.left}
      </EdgeLabel>
      <EdgeLabel className="top-1/2 right-0 translate-x-1/2 -translate-y-1/2 rotate-90 origin-center">
        {BOARD_AXES.right}
      </EdgeLabel>
    </>
  )
})

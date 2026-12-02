import { memo } from 'react'
import { BOARD_AXES, BOARD_SIZE } from '@/data/board'
import { cn } from '@/lib/cn'
import { QUALITY_LETTERS } from '@/types'

const STEPS = Array.from({ length: BOARD_SIZE }, (_, i) => i)
const pct = (i: number) => `${(i + 0.5) * (100 / BOARD_SIZE)}%`

/** Trapezoid plate attached to the frame, as the BOM / RUIM tabs of the posts. */
function EdgeTab({ children, side }: { children: string; side: 'top' | 'bottom' | 'left' | 'right' }) {
  const vertical = side === 'left' || side === 'right'
  return (
    <span
      aria-hidden
      className={cn(
        'poster-tab pointer-events-none absolute z-[2] text-[max(10px,2.3cqw)] whitespace-nowrap',
        side === 'top' && 'top-0 left-1/2 -translate-x-1/2 -translate-y-full',
        side === 'bottom' && 'bottom-0 left-1/2 -translate-x-1/2 translate-y-full',
        side === 'left' && 'top-1/2 left-0 -translate-x-full -translate-y-1/2',
        side === 'right' && 'top-1/2 right-0 translate-x-full -translate-y-1/2',
        vertical ? 'px-[0.35em] py-[1.4em] [writing-mode:vertical-rl]' : 'px-[1.4em] pt-[0.15em] pb-[0.1em]',
        side === 'left' && 'rotate-180',
      )}
      style={{
        clipPath:
          side === 'top'
            ? 'polygon(0.7em 0, calc(100% - 0.7em) 0, 100% 100%, 0 100%)'
            : side === 'bottom'
              ? 'polygon(0 0, 100% 0, calc(100% - 0.7em) 100%, 0.7em 100%)'
              : // Rotated 180° on the left, so both vertical tabs use the same shape.
                'polygon(0 0, 100% 0.7em, 100% calc(100% - 0.7em), 0 100%)',
      }}
    >
      {children}
    </span>
  )
}

/** The mirrored FALHA wordmark, huge and faint, behind the grid. */
export function BigWordmark({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 -rotate-[18deg] flex-col items-center font-serif leading-[0.78] text-white">
        <span className="text-[34cqw]">FALHA</span>
        <span className="-scale-y-100 text-[34cqw]">FALHA</span>
      </div>
    </div>
  )
}

/** Static decoration of the board: grid, axes, scale markers and edge tabs. */
export const BoardGrid = memo(function BoardGrid() {
  return (
    <>
      <BigWordmark className="rounded-[inherit] opacity-[0.045]" />
      {/* Cell grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgb(255 255 255 / 0.11) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.11) 1px, transparent 1px)',
          backgroundSize: `${100 / BOARD_SIZE}% ${100 / BOARD_SIZE}%`,
        }}
      />
      {/* Axes */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-white/90" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/90" />

      {/* Quality: circled letters along the vertical axis */}
      {STEPS.map((i) => (
        <span
          key={`q${i}`}
          aria-hidden
          className="pointer-events-none absolute flex size-[max(15px,2.5cqw)] -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-white font-[family-name:var(--font-display)] text-[max(9px,1.5cqw)] font-medium text-white"
          style={{
            top: pct(i),
            left: i < BOARD_SIZE / 2 ? 'calc(50% + max(6px, 1.1cqw))' : 'calc(50% - max(6px, 1.1cqw) - max(15px, 2.5cqw))',
          }}
        >
          {QUALITY_LETTERS[i]}
        </span>
      ))}
      {/* Interest: boxed numbers along the horizontal axis */}
      {STEPS.map((i) => (
        <span
          key={`i${i}`}
          aria-hidden
          className="pointer-events-none absolute flex h-[max(14px,2.3cqw)] min-w-[max(14px,2.3cqw)] -translate-x-1/2 items-center justify-center border-[1.5px] border-white px-[0.2em] font-[family-name:var(--font-display)] text-[max(9px,1.5cqw)] font-medium text-white tabular-nums"
          style={{
            left: pct(i),
            top: i < BOARD_SIZE / 2 ? 'calc(50% - max(6px, 1.1cqw) - max(14px, 2.3cqw))' : 'calc(50% + max(7px, 1.3cqw))',
          }}
        >
          {i + 1}
        </span>
      ))}

      <EdgeTab side="top">{BOARD_AXES.top}</EdgeTab>
      <EdgeTab side="bottom">{BOARD_AXES.bottom}</EdgeTab>
      <EdgeTab side="left">{BOARD_AXES.left}</EdgeTab>
      <EdgeTab side="right">{BOARD_AXES.right}</EdgeTab>
    </>
  )
})

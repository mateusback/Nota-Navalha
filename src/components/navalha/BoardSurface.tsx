import { forwardRef, type MouseEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { BoardPosition } from '@/types'
import { BoardGrid } from './BoardGrid'

interface BoardSurfaceProps {
  zoom: number
  label: string
  /** Clicks on empty space, as a 0…1 position (used for public votes). */
  onPointClick?: (position: BoardPosition) => void
  highlighted?: boolean
  children?: ReactNode
}

/** The square Nota Navalha board: grid, axes and whatever sits on top. */
export const BoardSurface = forwardRef<HTMLDivElement, BoardSurfaceProps>(function BoardSurface(
  { zoom, label, onPointClick, highlighted, children },
  ref,
) {
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!onPointClick || (event.target as HTMLElement).closest('button, a')) return
    const rect = event.currentTarget.getBoundingClientRect()
    onPointClick({ x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height })
  }

  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'grain relative mx-auto aspect-square rounded-[6px] border bg-ink-900 transition-colors duration-300',
        highlighted ? 'border-white/25' : 'border-white/10',
        onPointClick && 'cursor-crosshair',
      )}
      style={{
        width: `calc(${zoom} * min(100%, 820px, 100dvh - 220px))`,
        // Fits the screen at 100%; zooming in makes it scroll.
        minWidth: zoom > 1 ? `${320 * zoom}px` : undefined,
        boxShadow: '0 0 0 6px var(--color-ink-850), var(--shadow-lift)',
      }}
    >
      <BoardGrid />
      {children}
    </div>
  )
})

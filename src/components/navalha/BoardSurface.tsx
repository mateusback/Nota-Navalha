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
  /** Max width at 100% zoom. */
  maxWidth?: string
  children?: ReactNode
}

/** The square Nota Navalha board: dark grid in a grey frame, as in the Falha posts. */
export const BoardSurface = forwardRef<HTMLDivElement, BoardSurfaceProps>(function BoardSurface(
  { zoom, label, onPointClick, highlighted, maxWidth = 'min(100%, 820px, 100dvh - 220px)', children },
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
        'relative mx-auto aspect-square bg-[#151617] [container-type:inline-size] transition-shadow duration-300',
        onPointClick && 'cursor-crosshair',
      )}
      style={{
        width: `calc(${zoom} * ${maxWidth})`,
        // Fits the screen at 100%; zooming in makes it scroll.
        minWidth: zoom > 1 ? `${320 * zoom}px` : undefined,
        // Grey frame with a thin light rule inside, as in the posts.
        boxShadow: highlighted
          ? 'inset 0 0 0 1.5px rgb(255 255 255 / 0.55), 0 0 0 max(4px, 0.9cqw) #4a4d4f, 0 0 0 calc(max(4px, 0.9cqw) + 1px) rgb(255 255 255 / 0.35), 0 30px 60px -20px rgb(0 0 0 / 0.7)'
          : 'inset 0 0 0 1.5px rgb(255 255 255 / 0.35), 0 0 0 max(4px, 0.9cqw) #3a3c3e, 0 30px 60px -20px rgb(0 0 0 / 0.7)',
      }}
    >
      <BoardGrid />
      {children}
    </div>
  )
})

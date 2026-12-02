import { useRef, type ReactNode } from 'react'
import { useBoardZoom } from '@/hooks/useBoardZoom'
import { ZoomControls } from './ZoomControls'

interface BoardViewportProps {
  /** Left side of the toolbar above the board. */
  toolbar?: ReactNode
  children: (zoom: number) => ReactNode
}

/** Scrollable, zoomable frame around a board (pinch, Ctrl + wheel, buttons). */
export function BoardViewport({ toolbar, children }: BoardViewportProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const zoom = useBoardZoom(scrollRef)

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">{toolbar}</div>
        <ZoomControls
          zoom={zoom.zoom}
          onZoomIn={zoom.zoomIn}
          onZoomOut={zoom.zoomOut}
          onReset={zoom.reset}
          canZoomIn={zoom.canZoomIn}
          canZoomOut={zoom.canZoomOut}
        />
      </div>
      <div
        ref={scrollRef}
        className="-mx-5 overflow-auto px-10 py-12 sm:mx-0 sm:rounded-[var(--radius-card)] sm:border sm:border-white/[0.04] sm:bg-ink-950 sm:px-14"
        style={{ touchAction: 'pan-x pan-y' }}
      >
        {children(zoom.zoom)}
      </div>
    </div>
  )
}

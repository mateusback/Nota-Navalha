import { Minus, Plus } from 'lucide-react'
import { IconButton } from '@/components/ui'

interface ZoomControlsProps {
  zoom: number
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
  canZoomIn: boolean
  canZoomOut: boolean
}

export function ZoomControls({ zoom, onZoomIn, onZoomOut, onReset, canZoomIn, canZoomOut }: ZoomControlsProps) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-full border border-white/[0.07] bg-ink-900 p-0.5" role="group" aria-label="Zoom do gráfico">
      <IconButton label="Diminuir zoom" icon={<Minus />} size="sm" onClick={onZoomOut} disabled={!canZoomOut} />
      <button
        type="button"
        onClick={onReset}
        title="Restaurar zoom"
        className="w-12 text-center text-xs text-ink-300 tabular-nums hover:text-ink-100"
      >
        {Math.round(zoom * 100)}%
      </button>
      <IconButton label="Aumentar zoom" icon={<Plus />} size="sm" onClick={onZoomIn} disabled={!canZoomIn} />
    </div>
  )
}

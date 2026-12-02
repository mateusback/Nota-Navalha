import { STATUSES } from '@/data/statuses'
import { cn } from '@/lib/cn'
import type { GameStatus } from '@/types'

interface StatusPickerProps {
  value: GameStatus
  onChange: (status: GameStatus) => void
}

export function StatusPicker({ value, onChange }: StatusPickerProps) {
  return (
    <div role="radiogroup" aria-label="Status" className="flex flex-wrap gap-1.5">
      {STATUSES.map((status) => {
        const active = status.id === value
        return (
          <button
            key={status.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(status.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors duration-150',
              active ? 'bg-white/[0.06] text-ink-100' : 'border-white/[0.07] text-ink-400 hover:text-ink-100',
            )}
            style={active ? { borderColor: `${status.color}80` } : undefined}
          >
            <span className="size-1.5 rounded-full" style={{ backgroundColor: status.color }} aria-hidden />
            {status.label}
          </button>
        )
      })}
    </div>
  )
}

import { STATUS_BY_ID } from '@/data/statuses'
import { cn } from '@/lib/cn'
import type { GameStatus } from '@/types'

export function StatusDot({ status, className }: { status: GameStatus; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block size-1.5 shrink-0 rounded-full', className)}
      style={{ backgroundColor: STATUS_BY_ID[status].color }}
    />
  )
}

export function StatusBadge({ status, className }: { status: GameStatus; className?: string }) {
  const meta = STATUS_BY_ID[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border bg-ink-950/70 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-ink-200 backdrop-blur-md',
        className,
      )}
      style={{ borderColor: `${meta.color}40` }}
    >
      <StatusDot status={status} />
      {meta.label}
    </span>
  )
}

import { cn } from '@/lib/cn'

export function Spinner({ className, label = 'Carregando' }: { className?: string; label?: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn('inline-block size-4 animate-spin rounded-full border-[1.5px] border-ink-600 border-t-ink-100', className)}
    />
  )
}

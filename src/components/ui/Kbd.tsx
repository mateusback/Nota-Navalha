import { cn } from '@/lib/cn'

export function Kbd({ children, className }: { children: string; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-white/10 bg-ink-800 px-1.5 font-sans text-[11px] text-ink-300',
        className,
      )}
    >
      {children}
    </kbd>
  )
}

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon-only buttons need an accessible name. */
  label: string
  icon: ReactNode
  size?: 'sm' | 'md'
  variant?: 'ghost' | 'outline' | 'solid'
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, size = 'md', variant = 'ghost', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-200',
        'disabled:pointer-events-none disabled:opacity-40 [&>svg]:size-[18px]',
        size === 'sm' ? 'size-8' : 'size-10',
        variant === 'ghost' && 'text-ink-300 hover:bg-white/[0.06] hover:text-ink-100',
        variant === 'outline' && 'border border-white/10 text-ink-200 hover:border-white/25 hover:text-ink-100',
        variant === 'solid' && 'bg-paper text-ink-950 hover:bg-white',
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  )
})

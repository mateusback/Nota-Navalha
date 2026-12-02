import wordmark from '@/assets/brand/falha-wordmark.webp'
import { cn } from '@/lib/cn'

interface LogoProps {
  className?: string
}

/**
 * The Falha wordmark, cut out of the brand artwork (straightened, colour
 * removed, white). Sized by font-size, so `text-*` classes scale it as before.
 */
export function Logo({ className }: LogoProps) {
  return (
    <span className={cn('inline-flex select-none', className)} style={{ lineHeight: 1 }}>
      <img src={wordmark} alt="Falha" draggable={false} className="block h-[1.45em] w-auto max-w-none" />
    </span>
  )
}

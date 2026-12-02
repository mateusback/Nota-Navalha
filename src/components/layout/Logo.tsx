import { cn } from '@/lib/cn'

interface LogoProps {
  className?: string
}

/** Where the letters are cut, as a fraction of the font size (at the baseline). */
const CUT = '0.86em'

/**
 * The Falha wordmark: the upper part of a high-contrast serif "FALHA" and its
 * reflection, fused at the cut line, as in the brand artwork. Scales with font-size.
 */
export function Logo({ className }: LogoProps) {
  const half = 'block overflow-hidden'
  return (
    <span
      className={cn('inline-flex flex-col font-serif font-medium text-ink-100 select-none', className)}
      // Fixed optical size: the cut line is tuned for the display cut of Bodoni Moda.
      // line-height is inline on purpose: tailwind-merge drops leading-* next to text-size classes.
      style={{ fontVariationSettings: '"opsz" 96', lineHeight: 1 }}
    >
      <span className="sr-only">Falha</span>
      <span aria-hidden className={half} style={{ height: CUT }}>
        <span className="block tracking-[-0.01em]">FALHA</span>
      </span>
      <span aria-hidden className={cn(half, '-scale-y-100 opacity-80')} style={{ height: CUT }}>
        <span className="block tracking-[-0.01em]">FALHA</span>
      </span>
    </span>
  )
}

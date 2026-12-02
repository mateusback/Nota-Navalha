import { Cover } from '@/components/ui'
import { cn } from '@/lib/cn'

const initials = (title: string) =>
  title
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

/** A cover, or the title's initials on the Falha green when there is none. */
export function Thumb({ src, title, className }: { src?: string; title: string; className?: string }) {
  if (src) return <Cover src={src} title={title} width={420} decorative fallbackTitle={false} className={className} />
  return (
    <span
      aria-hidden
      className={cn(
        'flex items-center justify-center bg-gradient-to-br from-[#1d4a3a] to-[#0d2620] font-[family-name:var(--font-display)] font-semibold text-white/85 [container-type:inline-size]',
        className,
      )}
    >
      <span className="text-[30cqw] leading-none">{initials(title)}</span>
    </span>
  )
}

import { useState } from 'react'
import { cn } from '@/lib/cn'
import { resizeImage } from '@/lib/image'

interface CoverProps {
  src?: string
  title: string
  width?: 420 | 640 | 1280 | 1920
  className?: string
  /** Decorative when the title is printed right next to it. */
  decorative?: boolean
  eager?: boolean
  /** Print the title on the fallback artwork (off for hero backgrounds). */
  fallbackTitle?: boolean
}

/** Game artwork with a typographic fallback, so missing images still look intentional. */
export function Cover({ src, title, width = 640, className, decorative, eager, fallbackTitle = true }: CoverProps) {
  const [failed, setFailed] = useState(false)
  const url = resizeImage(src, width)

  return (
    <div className={cn('relative overflow-hidden bg-ink-800', className)}>
      {url && !failed ? (
        <img
          src={url}
          alt={decorative ? '' : `Capa de ${title}`}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <div
          className="@container relative flex size-full items-center justify-center bg-gradient-to-br from-forest-900 to-forest-950 p-3 text-center"
          role={decorative ? undefined : 'img'}
          aria-label={decorative ? undefined : title}
        >
          <div aria-hidden className="wordmark-pattern absolute inset-0 opacity-[0.04]" />
          {fallbackTitle && (
            <span className="relative line-clamp-3 font-serif text-[clamp(0.65rem,8cqi,1.75rem)] leading-tight text-ink-100/85">
              {title}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { Cover, Spinner } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { GameSearchResult } from '@/services/games'

interface SearchResultItemProps {
  id: string
  result: GameSearchResult
  active: boolean
  loading: boolean
  onHover: () => void
  onSelect: () => void
}

export function SearchResultItem({ id, result, active, loading, onHover, onSelect }: SearchResultItemProps) {
  const ref = useRef<HTMLLIElement>(null)

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest' })
  }, [active])

  return (
    <li
      ref={ref}
      id={id}
      role="option"
      aria-selected={active}
      onMouseEnter={onHover}
      onClick={onSelect}
      className={cn(
        'flex cursor-pointer items-center gap-4 rounded-xl px-3 py-2.5 transition-colors duration-150',
        active && 'bg-white/[0.05]',
      )}
    >
      <Cover src={result.coverUrl} title={result.title} width={420} decorative className="aspect-[16/9] w-24 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] text-ink-100">{result.title}</p>
        <p className="text-[13px] text-ink-500 tabular-nums">{result.year ?? 'Sem data'}</p>
      </div>
      {loading ? <Spinner /> : active && <span className="text-xs text-ink-500">Enter</span>}
    </li>
  )
}

import { Link } from 'react-router'
import { cn } from '@/lib/cn'
import { formatRelative } from '@/lib/format'
import type { HistoryEntry } from '@/types'

interface HistoryListProps {
  entries: HistoryEntry[]
  /** Hide the game title (when already on that game's page). */
  hideGame?: boolean
  className?: string
}

export function HistoryList({ entries, hideGame, className }: HistoryListProps) {
  if (!entries.length) return <p className="text-sm text-ink-500">Nada por aqui ainda.</p>
  return (
    <ol className={cn('relative space-y-4 border-l border-white/[0.07] pl-5', className)}>
      {entries.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute top-[7px] -left-[23.5px] size-1.5 rounded-full bg-ink-500" aria-hidden />
          <p className="text-sm text-ink-300">
            {!hideGame && e.gameTitle && (
              <>
                {e.gameId ? (
                  <Link to={`/jogo/${e.gameId}`} className="text-ink-100 hover:underline hover:underline-offset-4">
                    {e.gameTitle}
                  </Link>
                ) : (
                  <span className="text-ink-100">{e.gameTitle}</span>
                )}
                <span className="text-ink-600"> — </span>
              </>
            )}
            {e.message}
          </p>
          <time dateTime={e.at} className="text-xs text-ink-500" title={new Date(e.at).toLocaleString('pt-BR')}>
            {formatRelative(e.at)}
          </time>
        </li>
      ))}
    </ol>
  )
}

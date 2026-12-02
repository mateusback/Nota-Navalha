import { ExternalLink } from 'lucide-react'
import { cn } from '@/lib/cn'
import { formatDate, formatHours, formatList, getYear } from '@/lib/format'
import { howLongToBeatUrl } from '@/services/games'
import type { Game } from '@/types'

interface GameFactsProps {
  game: Game
  /** Compact = modal; full adds genres and estimated time. */
  variant?: 'compact' | 'full'
  className?: string
}

export function GameFacts({ game, variant = 'full', className }: GameFactsProps) {
  const facts: [string, React.ReactNode][] = [
    ['Ano', getYear(game.releaseDate) ?? '—'],
    ['Plataformas', formatList(game.platforms)],
    ['Desenvolvedora', formatList(game.developers)],
    ['Publisher', formatList(game.publishers)],
    ['Tempo zerado', formatHours(game.hoursPlayed)],
    ['Data', formatDate(game.completedAt)],
  ]
  if (variant === 'full') {
    facts.push(
      ['Gêneros', formatList(game.genres)],
      [
        'Tempo estimado',
        <span className="inline-flex flex-wrap items-center gap-x-2">
          {formatHours(game.estimatedHours)}
          <a
            href={howLongToBeatUrl(game.title)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-ink-500 hover:text-ink-200"
          >
            HowLongToBeat <ExternalLink className="size-3" aria-hidden />
          </a>
        </span>,
      ],
      ['Lançamento', formatDate(game.releaseDate)],
    )
  }

  return (
    <dl className={cn('grid grid-cols-2 gap-x-6 gap-y-5', className)}>
      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="eyebrow text-[10px]">{label}</dt>
          <dd className="mt-1.5 text-sm leading-snug text-ink-200">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

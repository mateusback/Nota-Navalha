import { useId } from 'react'
import { BOARD_SIZE } from '@/data/board'
import { getMember } from '@/data/members'
import { cn } from '@/lib/cn'
import { formatGrade, positionToGrade } from '@/lib/grade'
import { ratingEntries } from '@/lib/ratings'
import type { HostRatings } from '@/types'

interface MiniNavalhaProps {
  ratings: HostRatings
  className?: string
}

/** Small, static rendition of the board with each host's face where they graded. */
export function MiniNavalha({ ratings, className }: MiniNavalhaProps) {
  const clipId = useId()
  const entries = ratingEntries(ratings)
  const cells = Array.from({ length: BOARD_SIZE - 1 }, (_, i) => (i + 1) * 10)
  const label = entries.length
    ? `Nota Navalha: ${entries.map(([m, p]) => `${getMember(m)?.name} ${formatGrade(positionToGrade(p))}`).join(', ')}`
    : 'Ainda sem Nota Navalha'

  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} className={cn('aspect-square w-full', className)}>
      <defs>
        <clipPath id={clipId} clipPathUnits="objectBoundingBox">
          <circle cx="0.5" cy="0.5" r="0.5" />
        </clipPath>
      </defs>
      <rect x="0.5" y="0.5" width="99" height="99" rx="3" className="fill-ink-900 stroke-white/10" strokeWidth="0.6" />
      {cells.map((v) => (
        <g key={v} className="stroke-white/[0.05]" strokeWidth="0.4">
          <line x1={v} y1="1" x2={v} y2="99" />
          <line x1="1" y1={v} x2="99" y2={v} />
        </g>
      ))}
      <line x1="50" y1="1" x2="50" y2="99" className="stroke-ink-400" strokeWidth="0.6" />
      <line x1="1" y1="50" x2="99" y2="50" className="stroke-ink-400" strokeWidth="0.6" />
      {entries.map(([memberId, p]) => {
        const member = getMember(memberId)
        if (!member) return null
        const r = 7
        return (
          <g key={memberId}>
            <circle cx={p.x * 100} cy={p.y * 100} r={r + 1.2} className="fill-paper" />
            <image
              href={member.avatar}
              x={p.x * 100 - r}
              y={p.y * 100 - r}
              width={r * 2}
              height={r * 2}
              clipPath={`url(#${clipId})`}
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
        )
      })}
    </svg>
  )
}

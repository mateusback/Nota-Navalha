import { HostAvatar } from '@/components/navalha/HostAvatar'
import { MEMBERS } from '@/data/members'
import { cn } from '@/lib/cn'
import { getGrade } from '@/lib/stats'
import type { Game } from '@/types'
import { GradeMark } from './GradeMark'

/** Each host's grade for a game, with their face. */
export function HostGrades({ game, className }: { game: Game; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap gap-x-5 gap-y-3', className)}>
      {MEMBERS.map((m) => (
        <li key={m.id} className="flex items-center gap-2.5">
          <HostAvatar member={m} size={32} muted={!game.ratings[m.id]} />
          <span className="text-sm leading-tight">
            <span className="block text-xs text-ink-400">{m.name}</span>
            <GradeMark grade={getGrade(game, m.id)} size="sm" className="text-base" />
          </span>
        </li>
      ))}
    </ul>
  )
}

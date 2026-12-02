import { HostAvatar } from '@/components/navalha/HostAvatar'
import { MEMBERS } from '@/data/members'
import type { Game } from '@/types'
import { ListControls } from './ListControls'

/** Game page: each host's favourite and shelf for this game. */
export function HostListsPanel({ game }: { game: Game }) {
  return (
    <section aria-labelledby="lists-title">
      <h2 id="lists-title" className="eyebrow mb-4 font-sans">Na biblioteca de cada um</h2>
      <ul className="space-y-3">
        {MEMBERS.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 text-sm text-ink-200">
              <HostAvatar member={m} size={32} />
              {m.name}
            </span>
            <ListControls game={game} member={m.id} variant="full" />
          </li>
        ))}
      </ul>
    </section>
  )
}

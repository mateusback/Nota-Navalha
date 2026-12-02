import { ChevronLeft, ChevronRight, LayoutGrid, Search } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Cover, Modal } from '@/components/ui'
import { cn } from '@/lib/cn'
import { matchesQuery } from '@/lib/filters'
import { formatGrade } from '@/lib/grade'
import { getGrade } from '@/lib/stats'
import type { Game } from '@/types'

/** Small neighbour link: arrow, tiny cover and the title (hidden on small screens). */
function Neighbour({ game, dir }: { game?: Game; dir: 'prev' | 'next' }) {
  const Icon = dir === 'prev' ? ChevronLeft : ChevronRight
  if (!game) {
    return (
      <span className="flex size-10 items-center justify-center rounded-full border border-white/5 text-ink-700" aria-hidden>
        <Icon className="size-4" />
      </span>
    )
  }
  return (
    <Link
      to={`/nota-navalha/${game.id}`}
      aria-label={`${dir === 'prev' ? 'Jogo anterior' : 'Próximo jogo'}: ${game.title}`}
      title={game.title}
      className={cn(
        'group flex h-10 max-w-[240px] min-w-0 items-center gap-2 rounded-full border border-white/10 text-[13px] text-ink-300 transition-colors hover:border-white/30 hover:text-ink-100',
        dir === 'prev' ? 'pr-3 pl-1.5' : 'flex-row-reverse pr-1.5 pl-3',
      )}
    >
      <Icon className="size-4 shrink-0 transition-transform group-hover:scale-125" aria-hidden />
      <Cover src={game.coverUrl} title={game.title} width={420} decorative fallbackTitle={false} className="size-7 shrink-0 rounded-full" />
      <span className="hidden truncate sm:inline">{game.title}</span>
    </Link>
  )
}

/**
 * Moves between games' charts: previous / next (alphabetical, so the order never shifts),
 * the position in the list, and a searchable grid of every game.
 */
export function GameSwitcher({ games, activeId }: { games: Game[]; activeId: string }) {
  // Alphabetical: grading a game must not move it around under the prev/next buttons.
  const sorted = useMemo(() => [...games].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')), [games])
  const index = sorted.findIndex((g) => g.id === activeId)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  // [ and ] jump to the previous / next game (ignored while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input,textarea,select,[contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return
      const next = e.key === '[' ? sorted[index - 1] : e.key === ']' ? sorted[index + 1] : undefined
      if (next) navigate(`/nota-navalha/${next.id}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, navigate, sorted])

  if (sorted.length < 2) return null

  return (
    <>
      <nav aria-label="Trocar de jogo" className="flex flex-wrap items-center gap-2">
        <Neighbour game={sorted[index - 1]} dir="prev" />
        <span className="px-2 text-[12px] text-ink-500 tabular-nums" aria-live="polite">
          <span className="text-ink-200">{index + 1}</span> de {sorted.length}
        </span>
        <Neighbour game={sorted[index + 1]} dir="next" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="ml-1 inline-flex h-10 items-center gap-2 rounded-full border border-white/10 px-4 text-[13px] text-ink-300 transition-colors hover:border-white/30 hover:text-ink-100"
        >
          <LayoutGrid className="size-4" aria-hidden /> Todos os jogos
        </button>
      </nav>
      <Modal open={open} onClose={() => setOpen(false)} title="Escolher jogo" size="xl" position="top">
        <AllGames games={sorted} activeId={activeId} onPick={() => setOpen(false)} />
      </Modal>
    </>
  )
}

function AllGames({ games, activeId, onPick }: { games: Game[]; activeId: string; onPick: () => void }) {
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query)
  const visible = games.filter((g) => matchesQuery(g, deferred))
  // Open the dialog first, fill the grid on the next frame: the click feels instant on slow machines.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    <div>
      <label className="relative mb-5 block">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
        <input
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar jogo…"
          aria-label="Buscar jogo"
          className="h-11 w-full rounded-full border border-white/10 bg-ink-900 pr-4 pl-10 text-sm text-ink-100 placeholder:text-ink-600 focus:border-white/30 focus:outline-none"
        />
      </label>
      {!ready ? (
        <div className="h-[40dvh]" />
      ) : visible.length ? (
        <ul className="grid max-h-[60dvh] grid-cols-2 gap-3 overflow-auto p-1 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((g) => {
            const grade = getGrade(g)
            const active = g.id === activeId
            return (
              <li key={g.id}>
                <Link
                  to={`/nota-navalha/${g.id}`}
                  onClick={onPick}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group relative block overflow-hidden rounded-[10px] border-2 transition-[border-color,transform] duration-300 hover:-translate-y-0.5',
                    active ? 'border-paper' : 'border-transparent hover:border-white/30',
                  )}
                >
                  <Cover src={g.coverUrl} title={g.title} width={420} decorative className="aspect-video" />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/90 to-transparent px-2.5 pt-8 pb-2">
                    <span className="truncate text-[12px] font-medium text-white">{g.title}</span>
                    <span className="shrink-0 font-[family-name:var(--font-display)] text-[14px] font-semibold text-white">
                      {grade ? formatGrade(grade) : <span className="text-[11px] font-normal text-white/50">sem nota</span>}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-ink-500">Nenhum jogo com esse nome.</p>
      )}
    </div>
  )
}

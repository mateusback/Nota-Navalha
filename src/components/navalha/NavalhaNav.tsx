import { motion } from 'framer-motion'
import { useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router'
import { Cover } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatGrade } from '@/lib/grade'
import { getGrade } from '@/lib/stats'
import type { Game } from '@/types'

/** "Por jogo" / "Visão geral" switch shared by the Nota Navalha pages. */
export function NavalhaTabs({ mode, gameId }: { mode: 'game' | 'overview'; gameId?: string }) {
  const tabs = [
    { id: 'game', to: gameId ? `/nota-navalha/${gameId}` : '/nota-navalha', label: 'Por jogo' },
    { id: 'overview', to: '/nota-navalha/geral', label: 'Visão geral' },
  ] as const
  return (
    <nav aria-label="Modo da Nota Navalha" className="inline-flex rounded-full border border-white/10 bg-ink-900 p-1">
      {tabs.map((tab) => {
        const active = tab.id === mode
        return (
          <Link
            key={tab.id}
            to={tab.to}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative rounded-full px-4 py-1.5 text-[13px] transition-colors',
              active ? 'text-ink-950' : 'text-ink-300 hover:text-ink-100',
            )}
          >
            {active && (
              <motion.span
                layoutId="navalha-tab"
                className="absolute inset-0 rounded-full bg-paper"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{tab.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

/** Horizontal strip of covers to jump between games' charts. */
export function GameStrip({ games, activeId }: { games: Game[]; activeId?: string }) {
  const sorted = useMemo(() => [...games].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [games])
  const activeRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [activeId])

  if (!sorted.length) return null
  return (
    <nav aria-label="Escolher jogo" className="-mx-5 overflow-x-auto px-5 pb-2 [scrollbar-width:thin] sm:mx-0 sm:px-0">
      <ul className="flex gap-3">
        {sorted.map((game) => {
          const active = game.id === activeId
          const grade = getGrade(game)
          return (
            <li key={game.id} className="shrink-0">
              <Link
                ref={active ? activeRef : undefined}
                to={`/nota-navalha/${game.id}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative block w-36 overflow-hidden rounded-lg border transition-[border-color,transform,opacity] duration-300',
                  active ? 'border-paper' : 'border-white/10 opacity-60 hover:-translate-y-0.5 hover:opacity-100',
                )}
              >
                <Cover src={game.coverUrl} title={game.title} width={420} decorative className="aspect-video" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/90 to-transparent px-2 pt-6 pb-1.5">
                  <span className="truncate text-[11px] font-medium text-white">{game.title}</span>
                  {grade && (
                    <span className="font-[family-name:var(--font-display)] text-[13px] font-semibold text-white">
                      {formatGrade(grade)}
                    </span>
                  )}
                </span>
                {active && (
                  <motion.span
                    layoutId="game-strip-active"
                    className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-paper ring-inset"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

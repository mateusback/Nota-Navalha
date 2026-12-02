import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { cn } from '@/lib/cn'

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

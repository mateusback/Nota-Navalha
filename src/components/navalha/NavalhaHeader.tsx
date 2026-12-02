import type { ReactNode } from 'react'
import { NavalhaTabs } from './NavalhaNav'

interface NavalhaHeaderProps {
  mode: 'game' | 'overview'
  gameId?: string
  title: ReactNode
  actions?: ReactNode
}

/** Title row shared by the Nota Navalha pages. */
export function NavalhaHeader({ mode, gameId, title, actions }: NavalhaHeaderProps) {
  return (
    <header className="flex flex-col gap-5 pt-10 pb-6 sm:pt-14 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <p className="eyebrow mb-3">Nota Navalha · Qualidade × Interesse</p>
        <h1 className="truncate text-5xl leading-[0.95] sm:text-6xl">{title}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {actions}
        <NavalhaTabs mode={mode} gameId={gameId} />
      </div>
    </header>
  )
}

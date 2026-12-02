import { AnimatePresence, motion } from 'framer-motion'
import { LockKeyhole, LockKeyholeOpen, Menu, Plus, Search, Settings, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { IconButton, Kbd } from '@/components/ui'
import { NAV_ITEMS } from '@/data/navigation'
import { cn } from '@/lib/cn'
import { repository } from '@/services/repository'
import { useCanEdit, useEditorStore } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'
import { Logo } from './Logo'

export function Header() {
  const openAddGame = useUiStore((s) => s.openAddGame)
  const setCommandOpen = useUiStore((s) => s.setCommandOpen)
  const setEditModeOpen = useUiStore((s) => s.setEditModeOpen)
  const canEdit = useCanEdit()
  const unlocked = useEditorStore((s) => s.password !== '')
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setMenuOpen(false), [location.pathname])

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.05] bg-ink-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-5 sm:px-8">
        <Link to="/" className="shrink-0 rounded-md" aria-label="Falha — início">
          <Logo className="text-[30px]" />
        </Link>

        <nav aria-label="Principal" className="hidden flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'relative block rounded-full px-3.5 py-2 text-[13px] tracking-wide transition-colors duration-200',
                      isActive ? 'text-ink-100' : 'text-ink-400 hover:text-ink-100',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {item.label}
                      {isActive && (
                        <motion.span
                          layoutId="nav-indicator"
                          className="absolute inset-x-3.5 -bottom-[13px] h-px bg-ink-100"
                          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden h-9 items-center gap-2.5 rounded-full border border-white/[0.08] bg-ink-900 pr-1.5 pl-3.5 text-[13px] text-ink-400 transition-colors hover:border-white/15 hover:text-ink-200 md:flex"
          >
            <Search className="size-3.5" aria-hidden />
            Buscar
            <span className="flex gap-0.5">
              <Kbd>Ctrl</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
          <IconButton label="Buscar" icon={<Search />} className="md:hidden" onClick={() => setCommandOpen(true)} />
          {repository.requiresPassword && (
            <IconButton
              label={unlocked ? 'Modo edição ativo' : 'Entrar no modo edição'}
              icon={unlocked ? <LockKeyholeOpen /> : <LockKeyhole />}
              className={unlocked ? 'text-forest-300 hover:text-forest-300' : undefined}
              onClick={() => setEditModeOpen(true)}
            />
          )}
          {canEdit && (
            <IconButton label="Adicionar jogo (N)" icon={<Plus />} variant="solid" size="sm" className="mx-1" onClick={() => openAddGame()} />
          )}
          <Link
            to="/ajustes"
            aria-label="Ajustes"
            title="Ajustes"
            className="hidden size-10 items-center justify-center rounded-full text-ink-300 transition-colors hover:bg-white/[0.06] hover:text-ink-100 sm:inline-flex"
          >
            <Settings className="size-[18px]" />
          </Link>
          <IconButton
            label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            icon={menuOpen ? <X /> : <Menu />}
            className="lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
          />
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-nav"
            aria-label="Principal (mobile)"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-white/[0.05] lg:hidden"
          >
            <ul className="mx-auto max-w-7xl px-5 py-4 sm:px-8">
              {[...NAV_ITEMS, { to: '/ajustes', label: 'Ajustes', hotkey: '' }].map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      cn('block py-2.5 font-serif text-2xl', isActive ? 'text-ink-100' : 'text-ink-500')
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { AddGameDialog } from '@/components/add-game/AddGameDialog'
import { CommandPalette } from '@/components/command/CommandPalette'
import { GameDetailsModal } from '@/components/game/GameDetailsModal'
import { ShareDialog } from '@/components/share/ShareDialog'
import { ShortcutsDialog } from '@/components/settings/ShortcutsDialog'
import { Toaster } from '@/components/ui'
import { useGlobalShortcuts } from '@/hooks/useGlobalShortcuts'
import { Footer } from './Footer'
import { Header } from './Header'

export function AppLayout() {
  const location = useLocation()
  const outlet = useOutlet()
  useGlobalShortcuts()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-full bg-paper px-4 py-2 text-ink-950 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>
      <Header />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          id="conteudo"
          key={location.pathname}
          className="mx-auto w-full max-w-7xl flex-1 px-5 sm:px-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          {outlet}
        </motion.main>
      </AnimatePresence>
      <Footer />

      <CommandPalette />
      <AddGameDialog />
      <GameDetailsModal />
      <ShareDialog />
      <ShortcutsDialog />
      <Toaster />
    </div>
  )
}

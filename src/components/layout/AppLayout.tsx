import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { AddGameDialog } from '@/components/add-game/AddGameDialog'
import { CommandPalette } from '@/components/command/CommandPalette'
import { ShareDialog } from '@/components/share/ShareDialog'
import { EditModeDialog } from '@/components/settings/EditModeDialog'
import { ShortcutsDialog } from '@/components/settings/ShortcutsDialog'
import { Toaster } from '@/components/ui'
import { useGlobalShortcuts } from '@/hooks/useGlobalShortcuts'
import { useJournalStore } from '@/store/useJournalStore'
import { JournalStatus } from './JournalStatus'
import { Footer } from './Footer'
import { Header } from './Header'

export function AppLayout() {
  const location = useLocation()
  const outlet = useOutlet()
  useGlobalShortcuts()

  // Load the journal once and keep it in sync with changes made by others.
  useEffect(() => useJournalStore.getState().init(), [])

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
          <JournalStatus>{outlet}</JournalStatus>
        </motion.main>
      </AnimatePresence>
      <Footer />

      <CommandPalette />
      <AddGameDialog />
      <EditModeDialog />
      <ShareDialog />
      <ShortcutsDialog />
      <Toaster />
    </div>
  )
}

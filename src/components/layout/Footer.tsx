import { Link } from 'react-router'
import { Kbd } from '@/components/ui'
import { useUiStore } from '@/store/useUiStore'
import { repository } from '@/services/repository'
import { Logo } from './Logo'

export function Footer() {
  const setShortcutsOpen = useUiStore((s) => s.setShortcutsOpen)
  return (
    <footer className="mt-32 border-t border-white/[0.05]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 text-[13px] text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-4">
          <Logo className="text-xl text-ink-400" />
          <span>
            Game Journal · {repository.kind === 'supabase' ? 'diário público' : 'dados salvos apenas neste navegador'} · dados de
            jogos por{' '}
            <a href="https://rawg.io" target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-ink-200 hover:underline">
              RAWG
            </a>
          </span>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/ajustes" className="hover:text-ink-200">Backup</Link>
          <button type="button" onClick={() => setShortcutsOpen(true)} className="flex items-center gap-2 hover:text-ink-200">
            Atalhos <Kbd>?</Kbd>
          </button>
        </div>
      </div>
    </footer>
  )
}

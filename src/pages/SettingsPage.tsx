import { Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ApiKeyPanel } from '@/components/settings/ApiKeyPanel'
import { BackupPanel } from '@/components/settings/BackupPanel'
import { Button } from '@/components/ui'
import { useGames } from '@/hooks/useGames'
import { useJournalStore } from '@/store/useJournalStore'
import { useUiStore } from '@/store/useUiStore'

function Panel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-white/[0.06] py-10 md:grid-cols-[280px_1fr] md:gap-12">
      <div>
        <h2 className="text-2xl">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">{description}</p>
      </div>
      <div className="max-w-lg">{children}</div>
    </section>
  )
}

export function SettingsPage() {
  const games = useGames()
  const clearAll = useJournalStore((s) => s.clearAll)
  const toast = useUiStore((s) => s.toast)

  const onClear = () => {
    if (!window.confirm('Apagar todos os jogos, notas e reviews deste navegador? Exporte um backup antes.')) return
    clearAll()
    toast('Dados apagados')
  }

  return (
    <>
      <PageHeader eyebrow="Configuração" title="Ajustes" />
      <Panel title="Busca de jogos" description="A busca automática (capa, estúdio, plataformas, screenshots) usa a API da RAWG.">
        <ApiKeyPanel />
      </Panel>
      <Panel title="Backup" description={`Exporte seus ${games.length} jogos, reviews e histórico em JSON. Importar substitui os dados atuais.`}>
        <BackupPanel />
      </Panel>
      <Panel title="Apagar tudo" description="Remove todos os dados salvos neste navegador. Não dá para desfazer.">
        <Button variant="danger" icon={<Trash2 />} onClick={onClear} disabled={!games.length}>Apagar dados</Button>
      </Panel>
    </>
  )
}

import { Eraser, FlaskConical, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ApiKeyPanel } from '@/components/settings/ApiKeyPanel'
import { BackupPanel } from '@/components/settings/BackupPanel'
import { Button } from '@/components/ui'
import { demoGames } from '@/data/demo'
import { useGames } from '@/hooks/useGames'
import { repository } from '@/services/repository'
import { createSnapshot } from '@/services/backup'
import { AWARD_YEARS } from '@/data/awards'
import { getEditPassword, useCanEdit } from '@/store/useEditorStore'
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

/** Editors wipe strangers' votes: the charts' public votes, or one bolão year. */
function PublicVotesPanel() {
  const toast = useUiStore((s) => s.toast)
  const [busy, setBusy] = useState<'navalha' | 'bolao' | null>(null)
  const year = Math.max(...AWARD_YEARS)

  const clear = async (scope: 'navalha' | 'bolao') => {
    const what = scope === 'navalha' ? 'os votos do público em todos os gráficos da Nota Navalha' : `os votos do público no bolão de ${year}`
    if (!window.confirm(`Apagar ${what}? Os palpites de vocês não mudam. Não dá para desfazer.`)) return
    setBusy(scope)
    try {
      const n = await repository.clearPublicVotes(scope, scope === 'bolao' ? year : null, getEditPassword())
      toast(n ? `${n} ${n === 1 ? 'voto apagado' : 'votos apagados'}` : 'Não havia votos para apagar', { tone: 'success' })
    } catch (error) {
      toast(`Não foi possível limpar (${(error as Error).message}).`, { tone: 'error' })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button icon={<Eraser />} onClick={() => void clear('navalha')} disabled={busy !== null}>
        {busy === 'navalha' ? 'Limpando…' : 'Limpar votos da Nota Navalha'}
      </Button>
      <Button icon={<Eraser />} onClick={() => void clear('bolao')} disabled={busy !== null}>
        {busy === 'bolao' ? 'Limpando…' : `Limpar votos do bolão ${year}`}
      </Button>
    </div>
  )
}

export function SettingsPage() {
  const games = useGames()
  const canEdit = useCanEdit()
  const replaceAll = useJournalStore((s) => s.replaceAll)
  const toast = useUiStore((s) => s.toast)
  const setEditModeOpen = useUiStore((s) => s.setEditModeOpen)
  const shared = repository.kind === 'supabase'

  const onClear = async () => {
    const scope = shared ? 'do site, para todos os visitantes' : 'deste navegador'
    if (!window.confirm(`Apagar todos os jogos, notas e reviews ${scope}? Exporte um backup antes.`)) return
    try {
      await replaceAll(createSnapshot([], []))
      toast('Dados apagados')
    } catch (error) {
      toast((error as Error).message, { tone: 'error' })
    }
  }

  const onDemo = async () => {
    if (games.length && !window.confirm('Substituir os dados deste navegador pelos jogos de exemplo?')) return
    await replaceAll(createSnapshot(demoGames(), []))
    toast('Jogos de exemplo carregados', { tone: 'success' })
  }

  return (
    <>
      <PageHeader
        eyebrow="Configuração"
        title="Ajustes"
        description={
          shared
            ? 'O diário é público: todo mundo vê os mesmos jogos, notas e reviews.'
            : 'Modo local: os dados ficam só neste navegador.'
        }
      />
      {canEdit && (
        <Panel
          title="Busca de jogos"
          description="A busca automática (capa, estúdio, plataformas, screenshots) usa a API da RAWG. A chave fica salva só neste navegador."
        >
          <ApiKeyPanel />
        </Panel>
      )}
      <Panel
        title="Backup"
        description={`Exporte os ${games.length} jogos, reviews e histórico em JSON. Importar substitui todos os dados${shared ? ' do site' : ''}.`}
      >
        <BackupPanel canImport={canEdit} />
      </Panel>
      {!shared && (
        <Panel
          title="Dados de exemplo"
          description="Para testar localmente: jogos com notas, votos e promessas de cada apresentador. Só neste navegador."
        >
          <Button icon={<FlaskConical />} onClick={() => void onDemo()}>
            Carregar exemplo
          </Button>
        </Panel>
      )}
      {canEdit && (
        <Panel
          title="Votos do público"
          description="Apaga os votos de quem visita o site (o “?” nos gráficos e os votos do bolão). As notas e os palpites de vocês ficam."
        >
          <PublicVotesPanel />
        </Panel>
      )}
      {canEdit ? (
        <Panel title="Apagar tudo" description="Remove todos os jogos, notas e o histórico. Não dá para desfazer.">
          <Button variant="danger" icon={<Trash2 />} onClick={() => void onClear()} disabled={!games.length}>
            Apagar dados
          </Button>
        </Panel>
      ) : (
        <Panel title="Edição" description="Importar backups e apagar dados exige o modo edição.">
          <Button onClick={() => setEditModeOpen(true)}>Entrar no modo edição</Button>
        </Panel>
      )}
    </>
  )
}

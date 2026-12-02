import { Download, Share } from 'lucide-react'
import { Button, Modal, Spinner } from '@/components/ui'
import { useGame } from '@/hooks/useGames'
import { useShareImage } from '@/hooks/useShareImage'
import { SHARE_SIZE } from '@/services/shareImage'
import { useUiStore } from '@/store/useUiStore'

export function ShareDialog() {
  const id = useUiStore((s) => s.shareGameId)
  const openShare = useUiStore((s) => s.openShare)
  const game = useGame(id)
  const { state, download, share, canShare } = useShareImage(game)

  return (
    <Modal open={!!game} onClose={() => openShare(null)} title="Imagem para compartilhar" size="md">
      <div className="px-6 pt-4 pb-6">
        <p className="text-sm text-ink-400">Formato 4:5, pronto para o feed do Instagram.</p>
        <div
          className="mt-5 flex items-center justify-center overflow-hidden rounded-xl border border-white/[0.06] bg-ink-950"
          style={{ aspectRatio: `${SHARE_SIZE.width} / ${SHARE_SIZE.height}` }}
        >
          {state.status === 'ready' && (
            <img src={state.url} alt={`Imagem de compartilhamento de ${game?.title}`} className="size-full object-contain" />
          )}
          {state.status === 'loading' && <Spinner className="size-6" label="Gerando imagem" />}
          {state.status === 'error' && <p className="px-6 text-center text-sm text-danger">{state.error}</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          {canShare && (
            <Button icon={<Share />} onClick={share}>
              Compartilhar
            </Button>
          )}
          <Button variant="primary" icon={<Download />} onClick={download} disabled={state.status !== 'ready'}>
            Baixar PNG
          </Button>
        </div>
      </div>
    </Modal>
  )
}

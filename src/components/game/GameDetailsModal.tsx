import { ArrowUpRight, ImageDown, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button, Cover, Modal, StatusBadge } from '@/components/ui'
import { useGame } from '@/hooks/useGames'
import { getYear } from '@/lib/format'
import { getGrade } from '@/lib/stats'
import { useUiStore } from '@/store/useUiStore'
import { GameEditForm } from './GameEditForm'
import { GameFacts } from './GameFacts'
import { GradeMark } from './GradeMark'
import { MiniNavalha } from './MiniNavalha'
import { TagList } from './TagList'

/** Quick look opened from the Nota Navalha board (and anywhere else via the UI store). */
export function GameDetailsModal() {
  const id = useUiStore((s) => s.detailsGameId)
  const openDetails = useUiStore((s) => s.openDetails)
  const openShare = useUiStore((s) => s.openShare)
  const game = useGame(id)
  const [editing, setEditing] = useState(false)

  useEffect(() => setEditing(false), [id])

  const close = () => openDetails(null)

  return (
    <Modal open={!!game} onClose={close} title={game?.title ?? ''} hideTitle size="lg">
      {game && (
        <div>
          <div className="relative">
            <Cover src={game.bannerUrl ?? game.coverUrl} title={game.title} width={1280} eager className="aspect-[21/9] max-h-72 w-full" decorative fallbackTitle={false} />
            <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/30 to-transparent" />
            <StatusBadge status={game.status} className="absolute top-4 left-5" />
          </div>

          <div className="-mt-14 px-6 pb-6 sm:px-8 sm:pb-8">
            <div className="relative flex items-end justify-between gap-6">
              <div className="min-w-0">
                <p className="eyebrow">{getYear(game.releaseDate) ?? 'Ano desconhecido'}</p>
                <p className="mt-2 font-serif text-4xl leading-none text-ink-100 sm:text-5xl">{game.title}</p>
              </div>
              <GradeMark grade={getGrade(game)} size="md" className="text-5xl" />
            </div>

            {editing ? (
              <div className="mt-8">
                <GameEditForm game={game} onDone={() => setEditing(false)} />
              </div>
            ) : (
              <>
                {game.comment && (
                  <blockquote className="mt-8 border-l border-forest-500 pl-5 font-serif text-xl leading-snug text-ink-100 italic">
                    “{game.comment}”
                  </blockquote>
                )}

                <div className="mt-8 grid gap-8 sm:grid-cols-[1fr_160px]">
                  <GameFacts game={game} variant="compact" />
                  <div>
                    <MiniNavalha position={game.position} />
                    <p className="mt-2 text-center text-[11px] tracking-wide text-ink-500">Posição na Navalha</p>
                  </div>
                </div>

                <TagList tags={game.tags} className="mt-6" />

                <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-5">
                  <Button icon={<Pencil />} onClick={() => setEditing(true)}>Editar</Button>
                  <Button icon={<ImageDown />} variant="ghost" onClick={() => openShare(game.id)}>Gerar imagem</Button>
                  <Link
                    to={`/jogo/${game.id}`}
                    onClick={close}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-ink-300 hover:text-ink-100"
                  >
                    Abrir página <ArrowUpRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}

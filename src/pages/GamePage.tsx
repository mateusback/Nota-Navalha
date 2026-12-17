import { motion } from 'framer-motion'
import { ArrowLeft, ImageDown, Pencil, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode, lazy, Suspense } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { GameEditForm } from '@/components/game/GameEditForm'
import { GameFacts } from '@/components/game/GameFacts'
import { GradeMark } from '@/components/game/GradeMark'
import { HostGrades } from '@/components/game/HostGrades'
import { HostListsPanel } from '@/components/library/HostListsPanel'
import { MiniNavalha } from '@/components/game/MiniNavalha'
import { Screenshots } from '@/components/game/Screenshots'
import { TagList } from '@/components/game/TagList'
import { HistoryList } from '@/components/history/HistoryList'
import { MarkdownEditor } from '@/components/review/MarkdownEditor'
// The markdown renderer is ~180 KB: only fetched when there is a review to show.
const MarkdownView = lazy(() => import('@/components/review/MarkdownView').then((m) => ({ default: m.MarkdownView })))
import { Button, Cover, EmptyState, Modal, Segmented, StatusBadge } from '@/components/ui'
import { getMember, MEMBERS, type MemberId } from '@/data/members'
import { storage, STORAGE_KEYS } from '@/services/storage'
import { useGame } from '@/hooks/useGames'
import { getYear } from '@/lib/format'
import { getGrade } from '@/lib/stats'
import { useJournalStore } from '@/store/useJournalStore'
import { useCanEdit } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'
import type { Game } from '@/types'

function Block({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-white/[0.06] pt-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="text-2xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function Description({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false)
  const long = text.length > 700
  return (
    <div>
      <p className={`max-w-[68ch] text-[15px] leading-7 whitespace-pre-line text-ink-300 ${!expanded && long ? 'line-clamp-6' : ''}`}>{text}</p>
      {long && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-3 text-[13px] text-ink-400 underline-offset-4 hover:text-ink-100 hover:underline">
          {expanded ? 'Mostrar menos' : 'Ler mais'}
        </button>
      )}
    </div>
  )
}

/** Last host picked as a review's author on this device. */
function lastReviewer(): MemberId | undefined {
  const saved = storage.getItem(STORAGE_KEYS.reviewer)
  return typeof saved === 'string' && MEMBERS.some((m) => m.id === saved) ? (saved as MemberId) : undefined
}

function ReviewBlock({ game }: { game: Game }) {
  const updateGame = useJournalStore((s) => s.updateGame)
  const toast = useUiStore((s) => s.toast)
  const canEdit = useCanEdit()
  const [editing, setEditing] = useState(false)
  const [author, setAuthor] = useState<MemberId | undefined>(() => game.reviewBy ?? lastReviewer())
  const writer = getMember(game.reviewBy)

  return (
    <Block
      title="Review"
      action={canEdit && !editing && game.review && <Button size="sm" variant="ghost" icon={<Pencil />} onClick={() => setEditing(true)}>Editar</Button>}
    >
      {editing ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[13px] text-ink-400">Quem escreveu?</span>
            <Segmented
              label="Quem escreveu a review"
              value={author ?? ('' as MemberId)}
              onChange={setAuthor}
              options={MEMBERS.map((m) => ({ value: m.id, label: m.name }))}
            />
          </div>
          <MarkdownEditor
            initialValue={game.review ?? ''}
            onCancel={() => setEditing(false)}
            onSave={(review) => {
              const text = review.trim()
              if (text && !author) {
                toast('Escolha quem escreveu a review.', { tone: 'error' })
                return
              }
              if (author) void storage.setItem(STORAGE_KEYS.reviewer, author)
              updateGame(game.id, { review: text || undefined, reviewBy: text ? author : undefined })
              setEditing(false)
            }}
          />
        </div>
      ) : game.review ? (
        <>
          {writer && (
            <div className="mb-5 flex items-center gap-2.5 text-[13px] text-ink-400">
              <img src={writer.avatar} alt="" className="size-7 rounded-full object-cover" />
              <span>por <span className="text-ink-100">{writer.name}</span></span>
            </div>
          )}
          <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-white/[0.03]" />}>
            <MarkdownView source={game.review} />
          </Suspense>
        </>
      ) : !canEdit ? (
        <p className="text-sm text-ink-500">Ainda sem review.</p>
      ) : (
        <EmptyState
          title="Ainda sem review"
          description="Escreva com calma. Markdown funciona, a tipografia cuida do resto."
          action={<Button icon={<Pencil />} onClick={() => setEditing(true)}>Escrever review</Button>}
        />
      )}
    </Block>
  )
}

export function GamePage() {
  const { id } = useParams()
  const game = useGame(id)
  const history = useJournalStore((s) => s.history)
  const removeGame = useJournalStore((s) => s.removeGame)
  const openShare = useUiStore((s) => s.openShare)
  const toast = useUiStore((s) => s.toast)
  const navigate = useNavigate()
  const canEdit = useCanEdit()
  const [editing, setEditing] = useState(false)
  const gameHistory = useMemo(() => history.filter((h) => h.gameId === id).slice(0, 12), [history, id])

  if (!game) {
    return (
      <EmptyState
        className="mt-20"
        title="Jogo não encontrado"
        description="Talvez tenha sido removido ou o backup ainda não foi importado."
        action={<Link to="/biblioteca" className="text-sm text-ink-200 underline underline-offset-4">Voltar à biblioteca</Link>}
      />
    )
  }

  const grade = getGrade(game)
  const member = getMember(game.promise?.member)

  const onRemove = () => {
    if (!window.confirm(`Remover ${game.title} da biblioteca? Review e nota serão perdidas.`)) return
    removeGame(game.id)
    toast(`${game.title} removido`)
    navigate('/biblioteca')
  }

  return (
    <article>
      {/* Full-bleed hero */}
      <div className="relative left-1/2 w-screen -translate-x-1/2">
        <div className="grain relative h-[46vh] min-h-80 overflow-hidden">
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.06, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <Cover src={game.bannerUrl ?? game.coverUrl} title={game.title} width={1920} eager decorative fallbackTitle={false} className="size-full" />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/60 to-ink-950/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink-950/70 to-transparent" />
        </div>
      </div>

      <div className="relative -mt-56 flex flex-col gap-8 md:flex-row md:items-end">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm shrink-0 overflow-hidden rounded-[var(--radius-card)] border border-white/15 shadow-[var(--shadow-lift)]"
        >
          <Cover src={game.coverUrl} title={game.title} width={640} eager className="aspect-video" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 flex-1"
        >
          <Link to="/biblioteca" className="mb-5 inline-flex items-center gap-1.5 text-[13px] text-ink-400 hover:text-ink-100">
            <ArrowLeft className="size-3.5" aria-hidden /> Biblioteca
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={game.status} />
            {game.promise && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-0.5 text-[11px] text-ink-300">
                {member && <img src={member.avatar} alt="" className="size-4 rounded-full object-cover" />}
                Promessa {game.promise.year}
              </span>
            )}
          </div>
          <h1 className="mt-4 text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">{game.title}</h1>
          <p className="mt-3 text-[15px] text-ink-400">
            {[getYear(game.releaseDate), game.developers[0], game.genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}
          </p>
        </motion.div>
        <div className="flex shrink-0 items-center gap-2">
          {canEdit && <Button icon={<Pencil />} onClick={() => setEditing(true)}>Editar</Button>}
          <Button icon={<ImageDown />} onClick={() => openShare(game.id)}>Gerar imagem</Button>
        </div>
      </div>

      <div className="mt-16 grid gap-16 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-14">
          {game.comment && (
            <blockquote className="font-serif text-3xl leading-snug text-ink-100 italic sm:text-4xl">“{game.comment}”</blockquote>
          )}
          <ReviewBlock game={game} />
          {game.description && (
            <Block title="Sobre o jogo">
              <Description text={game.description} />
            </Block>
          )}
          {game.screenshots.length > 0 && (
            <Block title="Screenshots">
              <Screenshots images={game.screenshots} title={game.title} />
            </Block>
          )}
        </div>

        <aside className="space-y-10" aria-label="Detalhes">
          <section className="surface grain p-6">
            <p className="eyebrow">Nota Navalha</p>
            <div className="mt-4 flex items-end justify-between gap-4">
              <GradeMark grade={grade} size="xl" />
              <MiniNavalha ratings={game.ratings} className="w-24" />
            </div>
            <p className="mt-3 text-[13px] text-ink-500">{grade ? 'Média dos apresentadores' : 'Ainda sem nota'}</p>
            <HostGrades game={game} className="mt-5 border-t border-white/[0.06] pt-5" />
            <Link
              to={`/nota-navalha/${game.id}`}
              className="mt-5 inline-block text-[13px] text-ink-300 underline-offset-4 hover:underline"
            >
              {canEdit ? 'Dar nota no gráfico' : 'Ver no gráfico e votar'}
            </Link>
          </section>

          <HostListsPanel game={game} />
          <GameFacts game={game} />
          <TagList tags={game.tags} />

          <section>
            <h2 className="eyebrow mb-4 font-sans">Histórico</h2>
            <HistoryList entries={gameHistory} hideGame />
          </section>

          {canEdit && (
            <Button variant="danger" size="sm" icon={<Trash2 />} onClick={onRemove}>Remover jogo</Button>
          )}
        </aside>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title={`Editar ${game.title}`} size="lg">
        <div className="px-6 pt-4 pb-6">
          <GameEditForm game={game} onDone={() => setEditing(false)} />
        </div>
      </Modal>
    </article>
  )
}

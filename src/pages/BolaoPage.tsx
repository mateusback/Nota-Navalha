import { motion } from 'framer-motion'
import { Crown, ImageDown, Trophy, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { GOLD, NomineeCard } from '@/components/bolao/NomineeCard'
import { Logo } from '@/components/layout/Logo'
import { HostAvatar } from '@/components/navalha/HostAvatar'
import { YearSwitcher } from '@/components/promises/YearSwitcher'
import { Button, EmptyState } from '@/components/ui'
import { AWARD_YEARS, AWARDS, CATEGORY_PT, type AwardCategory, type AwardsYear } from '@/data/awards'
import { getMember, MEMBERS, type MemberId } from '@/data/members'
import { useAwards } from '@/hooks/useAwards'
import { useGameProvider } from '@/hooks/useGameProvider'
import { useGames } from '@/hooks/useGames'
import { scoreboard } from '@/lib/awards'
import { cn } from '@/lib/cn'
import { sfx } from '@/lib/sfx'
import { useCanEdit } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'
import type { AwardsState, AwardVotes } from '@/types'

/** Who the clicks are for: a host's pick, the official winner, or my public vote. */
type Mode = MemberId | 'winner' | 'public'

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const daysUntil = (date: string) => Math.ceil((new Date(`${date}T23:00:00`).getTime() - Date.now()) / 86_400_000)

/** Bolão do The Game Awards: each host picks a nominee per category, the public votes, the winners settle it. */
export function BolaoPage() {
  const current = new Date().getFullYear()
  const [params, setParams] = useSearchParams()
  const year = Number(params.get('ano')) || (AWARDS[current] ? current : AWARD_YEARS[0])
  const setYear = (y: number) => setParams(y === current ? {} : { ano: String(y) }, { replace: true })
  const awards = AWARDS[year]

  return (
    <>
      <section className="relative mt-6 overflow-hidden rounded-[var(--radius-card)] bg-[radial-gradient(120%_120%_at_20%_0%,#2b2410_0%,#0c0b08_55%,#050505_100%)] px-6 py-10 sm:px-10 sm:py-12">
        <span aria-hidden className="pointer-events-none absolute -top-40 -right-20 size-[520px] rounded-full opacity-25 blur-3xl" style={{ background: GOLD }} />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-end gap-5">
            <Logo className="text-[clamp(40px,7vw,84px)] text-white" />
            <div className="pb-[0.15em]">
              <h1 className="font-[family-name:var(--font-display)] text-[clamp(32px,5.5vw,64px)] leading-[0.9] font-semibold tracking-wide text-white uppercase">
                Bolão
              </h1>
              <p className="mt-1 text-[13px] tracking-[0.2em] uppercase" style={{ color: GOLD }}>
                The Game Awards
              </p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <YearSwitcher year={year} years={AWARD_YEARS} onChange={setYear} />
            {awards && <Countdown date={awards.date} />}
          </div>
        </div>
      </section>

      {awards ? (
        <Bolao key={year} awards={awards} />
      ) : (
        <EmptyState
          className="mt-16"
          title={`Indicados de ${year} ainda não chegaram`}
          description="Os indicados saem em novembro. Quando sair a lista, é só pedir para atualizar o site."
        />
      )}
    </>
  )
}

function Countdown({ date }: { date: string }) {
  const days = daysUntil(date)
  const day = new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
  return (
    <p className="text-[13px] text-white/70">
      {days > 1 ? (
        <>
          Cerimônia em {day} · <span className="font-semibold text-white">faltam {days} dias</span>
        </>
      ) : days >= 0 ? (
        <span className="font-semibold text-white">{days === 1 ? 'É amanhã!' : 'É hoje!'}</span>
      ) : (
        <>Cerimônia de {day} · resultado abaixo</>
      )}
    </p>
  )
}

function Bolao({ awards }: { awards: AwardsYear }) {
  const canEdit = useCanEdit()
  const { state, votes, status, pick, setWinner, vote, saveCovers } = useAwards(awards.year)
  const [mode, setMode] = useState<Mode>(canEdit ? MEMBERS[0].id : 'public')
  const effectiveMode: Mode = canEdit ? mode : 'public'
  const games = useGames()

  // Covers: saved by an editor, or borrowed from games already in the journal.
  const journalCovers = useMemo(() => {
    const map = new Map<string, string>()
    for (const g of games) if (g.coverUrl) map.set(norm(g.title), g.coverUrl)
    return map
  }, [games])
  const coverOf = (id: string, title: string) => state.covers[id] ?? journalCovers.get(norm(title))

  const choose = (category: AwardCategory, nominee: string) => {
    if (effectiveMode === 'public') {
      const off = votes.mine[category.id] === nominee
      void vote(category.id, off ? null : nominee)
      if (off) sfx.remove()
      else sfx.pick()
    } else if (effectiveMode === 'winner') {
      const off = state.winners[category.id] === nominee
      void setWinner(category.id, off ? null : nominee)
      if (off) sfx.remove()
      else sfx.complete()
    } else {
      const off = state.picks[effectiveMode]?.[category.id] === nominee
      void pick(effectiveMode, category.id, off ? null : nominee)
      if (off) sfx.remove()
      else sfx.stamp(effectiveMode)
    }
  }

  if (status === 'error') {
    return (
      <EmptyState
        className="mt-16"
        title="Não deu para carregar o bolão"
        description="Se o site acabou de ganhar o bolão, falta rodar o arquivo supabase/bolao.sql no Supabase (SQL Editor → Run)."
      />
    )
  }

  const selectedIn = (category: string): string | undefined =>
    effectiveMode === 'public' ? votes.mine[category] : effectiveMode === 'winner' ? state.winners[category] : state.picks[effectiveMode]?.[category]

  return (
    <>
      <Scoreboard awards={awards} state={state} votes={votes} />

      {/* Who is choosing + jump to a category. */}
      <div className="sticky top-16 z-20 -mx-5 mt-8 border-b border-white/[0.08] bg-ink-950/95 px-5 pt-3 pb-2 backdrop-blur-md sm:-mx-8 sm:px-8">
        <div className="flex flex-wrap items-center gap-3">
          {canEdit ? (
            <ModePicker mode={mode} onChange={setMode} />
          ) : (
            <p className="px-2 text-[13px] text-ink-300">
              <span className="font-medium text-ink-100">Seu voto:</span> toque no indicado que você acha que leva em cada categoria.
            </p>
          )}
          {canEdit && <CoverFinder awards={awards} hasCover={(id, title) => !!coverOf(id, title)} onFound={saveCovers} />}
        </div>
        <nav aria-label="Categorias" className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
          {awards.categories.map((c) => {
            const done = !!selectedIn(c.id)
            return (
              <a
                key={c.id}
                href={`#cat-${c.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  document.getElementById(`cat-${c.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] whitespace-nowrap transition-colors',
                  done ? 'border-white/25 text-ink-100' : 'border-white/10 text-ink-400 hover:text-ink-100',
                )}
              >
                <span className={cn('size-1.5 rounded-full', done ? 'bg-paper' : 'bg-white/20')} aria-hidden />
                {CATEGORY_PT[c.id] ?? c.name}
                {state.winners[c.id] && <Trophy className="size-3" style={{ color: GOLD }} aria-label="com vencedor" />}
              </a>
            )
          })}
        </nav>
      </div>

      <div className="mt-10 space-y-14">
        {awards.categories.map((category) => {
          const winner = state.winners[category.id]
          const counts = votes.counts[category.id] ?? {}
          const total = Object.values(counts).reduce((a, b) => a + b, 0)
          const selected = selectedIn(category.id)
          return (
            <section key={category.id} id={`cat-${category.id}`} aria-labelledby={`h-${category.id}`} className="scroll-mt-48">
              <header className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 id={`h-${category.id}`} className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-wide text-ink-100 uppercase">
                    {CATEGORY_PT[category.id] ?? category.name}
                  </h2>
                  <p className="text-[12px] text-ink-500">{category.name}</p>
                </div>
                <p className="text-[12px] text-ink-500 tabular-nums">
                  {total > 0 ? `${total} ${total === 1 ? 'voto' : 'votos'} do público` : 'Sem votos do público ainda'}
                </p>
              </header>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {category.nominees.map((n, i) => (
                  <NomineeCard
                    key={n.id}
                    nominee={n}
                    index={i}
                    cover={coverOf(n.id, n.coverQuery ?? n.title)}
                    pickedBy={MEMBERS.filter((m) => state.picks[m.id]?.[category.id] === n.id)}
                    selected={selected === n.id}
                    winner={winner === n.id}
                    lost={!!winner && winner !== n.id}
                    share={total ? (counts[n.id] ?? 0) / total : null}
                    onSelect={() => choose(category, n.id)}
                    actionLabel={actionLabel(effectiveMode, selected === n.id)}
                  />
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </>
  )
}

function actionLabel(mode: Mode, selected: boolean): string {
  if (mode === 'public') return selected ? 'Seu voto. Toque para tirar.' : 'Votar neste.'
  if (mode === 'winner') return selected ? 'Vencedor. Toque para desmarcar.' : 'Marcar como vencedor.'
  const name = getMember(mode)?.name ?? mode
  return selected ? `Palpite de ${name}. Toque para tirar.` : `Palpite de ${name}.`
}

function ModePicker({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const options: { id: Mode; label: string }[] = [
    ...MEMBERS.map((m) => ({ id: m.id as Mode, label: m.name })),
    { id: 'winner', label: 'Vencedor' },
    { id: 'public', label: 'Meu voto' },
  ]
  return (
    <div role="radiogroup" aria-label="Escolhendo para" className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 p-1">
      <span className="px-2 text-[11px] tracking-[0.18em] text-ink-500 uppercase">Palpite de</span>
      {options.map((o) => {
        const active = o.id === mode
        const member = getMember(o.id)
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={cn('relative flex items-center gap-1.5 rounded-full py-1 pr-3 text-[13px] transition-colors', member ? 'pl-1' : 'pl-3', active ? 'text-ink-950' : 'text-ink-300 hover:text-ink-100')}
          >
            {active && (
              <motion.span
                layoutId="bolao-mode"
                className="absolute inset-0 rounded-full"
                style={{ background: o.id === 'winner' ? GOLD : 'var(--color-paper)' }}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {member && <HostAvatar member={member} size={24} />}
              {o.id === 'winner' && <Trophy className="size-3.5" aria-hidden />}
              {o.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Scoreboard({ awards, state, votes }: { awards: AwardsYear; state: AwardsState; votes: AwardVotes }) {
  const rows = scoreboard(awards, state, votes)
  const decided = awards.categories.filter((c) => state.winners[c.id]).length
  const leader = decided > 0 && rows[0].hits > 0 ? rows[0] : null
  const total = awards.categories.length
  return (
    <section aria-label="Placar do bolão" className="mt-6">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="eyebrow font-sans">Placar</h2>
        <p className="text-[12px] text-ink-500 tabular-nums">
          {decided ? `${decided} de ${total} categorias decididas` : `${total} categorias · resultado na cerimônia`}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {rows.map((row) => {
          const member = row.id === 'public' ? undefined : getMember(row.id)
          const isLeader = leader?.id === row.id
          return (
            <motion.li
              key={row.id}
              layout
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className={cn('surface relative flex items-center gap-2.5 p-3 sm:gap-3 sm:p-4', isLeader && 'border-transparent')}
              style={isLeader ? { boxShadow: `0 0 0 2px ${GOLD}, 0 18px 40px -16px ${GOLD}88` } : undefined}
            >
              {isLeader && (
                <Crown className="absolute -top-3 left-6 size-6 -rotate-12 drop-shadow" style={{ color: GOLD, fill: GOLD }} aria-label="Na frente" />
              )}
              {member ? (
                <HostAvatar member={member} size="clamp(34px, 9vw, 48px)" />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-ink-300 sm:size-12">
                  <Users className="size-5" aria-hidden />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-[family-name:var(--font-display)] text-base font-semibold tracking-wide text-ink-100 uppercase sm:text-lg">
                  {member?.name ?? 'Público'}
                </p>
                <p className="hidden text-[12px] text-ink-500 tabular-nums sm:block">
                  {row.id === 'public' ? 'favorito de cada categoria' : `${row.picked}/${total} palpites`}
                </p>
              </div>
              <p className="text-right">
                <span className="block font-serif text-2xl leading-none text-ink-100 tabular-nums sm:text-3xl">{decided ? row.hits : '–'}</span>
                <span className="text-[10px] tracking-wider text-ink-500 uppercase">acertos</span>
              </p>
            </motion.li>
          )
        })}
      </ul>
    </section>
  )
}

/** Editors with a RAWG key: fetch covers for every nominee that has none yet. */
function CoverFinder({
  awards,
  hasCover,
  onFound,
}: {
  awards: AwardsYear
  hasCover: (id: string, title: string) => boolean
  onFound: (covers: Record<string, string>) => Promise<void>
}) {
  const provider = useGameProvider()
  const toast = useUiStore((s) => s.toast)
  const [progress, setProgress] = useState<string | null>(null)
  const missing = useMemo(() => {
    const seen = new Map<string, string>()
    for (const c of awards.categories) for (const n of c.nominees) if (!seen.has(n.id) && !hasCover(n.id, n.coverQuery ?? n.title)) seen.set(n.id, n.coverQuery ?? n.title)
    return [...seen]
  }, [awards, hasCover])
  const ran = useRef(false)
  const run = async () => {
    if (!provider) return
    const found: Record<string, string> = {}
    let done = 0
    const queue = [...missing]
    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        const [id, query] = item
        try {
          const hit = (await provider.search(query)).find((r) => r.coverUrl)
          if (hit?.coverUrl) found[id] = hit.coverUrl
        } catch {
          // A miss is fine: the initials stay.
        }
        setProgress(`${++done}/${missing.length}`)
      }
    }
    await Promise.all([worker(), worker(), worker()])
    if (Object.keys(found).length) await onFound(found)
    setProgress(null)
    if (Object.keys(found).length) toast(`${Object.keys(found).length} capas encontradas e salvas`, { tone: 'success' })
  }

  // Covers are fetched by the first editor who opens the page, then saved for everyone.
  useEffect(() => {
    if (!provider || !missing.length || ran.current) return
    ran.current = true
    void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, missing.length])

  if (!provider || !missing.length) return null

  return (
    <Button size="sm" icon={<ImageDown />} onClick={() => void run()} disabled={!!progress} className="ml-auto">
      {progress ? `Buscando capas ${progress}` : `Buscar ${missing.length} capas`}
    </Button>
  )
}

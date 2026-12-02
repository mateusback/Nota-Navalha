import { AnimatePresence, motion } from 'framer-motion'
import { Plus, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { GameCard } from '@/components/game/GameCard'
import { EditOnly } from '@/components/layout/EditOnly'
import { PageHeader } from '@/components/layout/PageHeader'
import { ListControls } from '@/components/library/ListControls'
import { HostAvatar } from '@/components/navalha/HostAvatar'
import { Button, EmptyState } from '@/components/ui'
import { MEMBERS, type MemberId } from '@/data/members'
import { useGames } from '@/hooks/useGames'
import { cn } from '@/lib/cn'
import { matchesQuery } from '@/lib/filters'
import { inList, LIBRARY_LISTS, listCounts, type LibraryList } from '@/lib/lists'
import { useUiStore } from '@/store/useUiStore'

const isMember = (v: string | null): v is MemberId => MEMBERS.some((m) => m.id === v)
const isList = (v: string | null): v is LibraryList => LIBRARY_LISTS.some((l) => l.id === v)

/** Each host's shelves: Favoritos, Wishlist, Zerados and Backlog. */
export function LibraryPage() {
  const games = useGames()
  const openAddGame = useUiStore((s) => s.openAddGame)
  const [params, setParams] = useSearchParams()
  const person: MemberId = isMember(params.get('pessoa')) ? (params.get('pessoa') as MemberId) : MEMBERS[0].id
  const list: LibraryList = isList(params.get('lista')) ? (params.get('lista') as LibraryList) : 'favorites'
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query)

  const select = (next: { pessoa?: MemberId; lista?: LibraryList }) =>
    setParams({ pessoa: next.pessoa ?? person, lista: next.lista ?? list }, { replace: true })

  const counts = useMemo(() => listCounts(games, person), [games, person])
  const visible = useMemo(
    () =>
      games
        .filter((g) => inList(g, person, list) && matchesQuery(g, deferred))
        .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')),
    [games, person, list, deferred],
  )
  const member = MEMBERS.find((m) => m.id === person)!
  const listMeta = LIBRARY_LISTS.find((l) => l.id === list)!
  // Adding from a list puts the game straight on it.
  const addHere = () =>
    openAddGame({ lists: { [person]: list === 'favorites' ? { favorite: true } : { shelf: list } } })

  return (
    <>
      <PageHeader
        eyebrow={`${games.length} ${games.length === 1 ? 'jogo' : 'jogos'} no diário`}
        title="Biblioteca"
        actions={
          <EditOnly>
            <Button variant="primary" icon={<Plus />} onClick={addHere}>
              Adicionar em {listMeta.label}
            </Button>
          </EditOnly>
        }
      />

      {/* Whose library */}
      <nav aria-label="De quem" className="flex flex-wrap gap-3">
        {MEMBERS.map((m) => {
          const active = m.id === person
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => select({ pessoa: m.id })}
              className={cn(
                'relative flex items-center gap-3 rounded-full border py-1.5 pr-5 pl-1.5 transition-colors',
                active ? 'border-paper bg-paper text-ink-950' : 'border-white/10 text-ink-300 hover:border-white/25 hover:text-ink-100',
              )}
            >
              <motion.span animate={active ? { rotate: [0, -8, 6, 0], scale: [1, 1.15, 1] } : {}} transition={{ duration: 0.5 }}>
                <HostAvatar member={m} size={40} />
              </motion.span>
              <span className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide uppercase">{m.name}</span>
            </button>
          )
        })}
      </nav>

      {/* Which list + search */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label={`Listas de ${member.name}`} className="flex flex-wrap rounded-full border border-white/10 bg-ink-900 p-1">
          {LIBRARY_LISTS.map((l) => {
            const active = l.id === list
            return (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => select({ lista: l.id })}
                className={cn('relative rounded-full px-4 py-1.5 text-[13px] transition-colors', active ? 'text-ink-950' : 'text-ink-300 hover:text-ink-100')}
              >
                {active && (
                  <motion.span layoutId="library-list" className="absolute inset-0 rounded-full bg-paper" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">
                  {l.label} <span className={cn('tabular-nums', active ? 'text-ink-600' : 'text-ink-500')}>{counts[l.id]}</span>
                </span>
              </button>
            )
          })}
        </div>
        <label className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Buscar em ${listMeta.label.toLowerCase()}…`}
            aria-label="Buscar na lista"
            className="h-10 w-full rounded-full border border-white/10 bg-ink-900 pr-4 pl-10 text-sm text-ink-100 placeholder:text-ink-600 focus:border-white/30 focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${person}:${list}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {visible.length ? (
              <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((g, i) => (
                  <GameCard key={g.id} game={g} index={i} showStatus={false} footer={<ListControls game={g} member={person} />} />
                ))}
              </div>
            ) : (
              <EmptyState
                title={query ? 'Nada com essa busca' : `${listMeta.label} de ${member.name}`}
                description={query ? 'Tente outro nome.' : listMeta.empty}
                action={
                  !query && (
                    <EditOnly>
                      <Button variant="primary" icon={<Plus />} onClick={addHere}>
                        Adicionar jogo
                      </Button>
                    </EditOnly>
                  )
                }
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  )
}

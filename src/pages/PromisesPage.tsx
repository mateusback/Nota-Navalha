import { AnimatePresence } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { EditOnly } from '@/components/layout/EditOnly'
import { PromiseCard } from '@/components/promises/PromiseCard'
import { PromiseProgress } from '@/components/promises/PromiseProgress'
import { Button, EmptyState, Select } from '@/components/ui'
import { MEMBERS } from '@/data/members'
import { STATUSES } from '@/data/statuses'
import { useGames } from '@/hooks/useGames'
import { toRoman } from '@/lib/format'
import { promiseProgress } from '@/lib/stats'
import { useUiStore } from '@/store/useUiStore'

const STATUS_ORDER = Object.fromEntries(STATUSES.map((s, i) => [s.id, i]))

export function PromisesPage() {
  const games = useGames()
  const openAddGame = useUiStore((s) => s.openAddGame)
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const [member, setMember] = useState('')

  const years = useMemo(() => {
    const set = new Set([currentYear, ...games.flatMap((g) => (g.promise ? [g.promise.year] : []))])
    return [...set].sort((a, b) => b - a)
  }, [games, currentYear])

  const promises = useMemo(
    () =>
      games
        .filter((g) => g.promise?.year === year && (!member || g.promise.member === member))
        .sort((a, b) => STATUS_ORDER[b.status] - STATUS_ORDER[a.status] || a.title.localeCompare(b.title, 'pt-BR')),
    [games, year, member],
  )
  const progress = useMemo(() => promiseProgress(games, year), [games, year])

  return (
    <>
      <PageHeader
        eyebrow="O que juramos jogar"
        title="Promessas"
        suffix={toRoman(year)}
        actions={
          <>
            {years.length > 1 && (
              <Select aria-label="Ano" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-32">
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </Select>
            )}
            <Select aria-label="Quem prometeu" value={member} onChange={(e) => setMember(e.target.value)} className="w-40">
              <option value="">Todos</option>
              {MEMBERS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
            <EditOnly>
              <Button variant="primary" icon={<Plus />} onClick={() => openAddGame({ status: 'owned', promise: { year } })}>
                Nova promessa
              </Button>
            </EditOnly>
          </>
        }
      />

      <PromiseProgress progress={progress} year={year} />

      {promises.length ? (
        <ul className="mt-14 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {promises.map((g, i) => <PromiseCard key={g.id} game={g} index={i} />)}
          </AnimatePresence>
        </ul>
      ) : (
        <EmptyState
          className="mt-14"
          title={`Nenhuma promessa para ${year}`}
          description="Escolha os jogos que você jura terminar este ano."
          action={
            <EditOnly>
              <Button variant="primary" icon={<Plus />} onClick={() => openAddGame({ status: 'owned', promise: { year } })}>
                Nova promessa
              </Button>
            </EditOnly>
          }
        />
      )}
    </>
  )
}

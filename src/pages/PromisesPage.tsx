import { AnimatePresence } from 'framer-motion'
import { useMemo, useState } from 'react'
import { BigWordmark } from '@/components/navalha/BoardGrid'
import { Logo } from '@/components/layout/Logo'
import { PromiseCard } from '@/components/promises/PromiseCard'
import { PromiseColumn } from '@/components/promises/PromiseColumn'
import { PromiseProgress } from '@/components/promises/PromiseProgress'
import { Select } from '@/components/ui'
import { MEMBERS } from '@/data/members'
import { useGames } from '@/hooks/useGames'
import { toRoman } from '@/lib/format'
import { promiseProgress } from '@/lib/stats'

/** The year's promises, laid out like the Falha artwork: one column per host. */
export function PromisesPage() {
  const games = useGames()
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)

  const years = useMemo(() => {
    const set = new Set([currentYear, ...games.flatMap((g) => (g.promise ? [g.promise.year] : []))])
    return [...set].sort((a, b) => b - a)
  }, [games, currentYear])

  const ofYear = useMemo(() => games.filter((g) => g.promise?.year === year), [games, year])
  const byMember = (id: string) => ofYear.filter((g) => g.promise?.member === id)
  const unowned = ofYear.filter((g) => !MEMBERS.some((m) => m.id === g.promise?.member))
  const progress = useMemo(() => promiseProgress(games, year), [games, year])

  return (
    <>
      {/* The artwork: green concrete, FALHA + PROMESSAS + year in roman numerals. */}
      <section
        aria-labelledby="promises-title"
        className="concrete-forest relative mt-8 overflow-hidden rounded-[var(--radius-card)] px-5 pt-8 pb-10 sm:px-10 sm:pt-10"
      >
        <BigWordmark className="opacity-[0.07] [container-type:inline-size]" />
        <header className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-end gap-5">
            <Logo className="text-[clamp(44px,8vw,96px)] text-white" />
            <div className="pb-[0.4em]">
              <h1 id="promises-title" className="font-[family-name:var(--font-display)] text-[clamp(32px,5.5vw,64px)] leading-[0.9] font-semibold tracking-wide text-white uppercase">
                Promessas
              </h1>
              <p className="font-[family-name:var(--font-display)] text-[clamp(18px,2.6vw,30px)] font-light tracking-[0.12em] text-white/80">
                {toRoman(year)}
              </p>
            </div>
          </div>
          {years.length > 1 && (
            <Select aria-label="Ano" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-32">
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
          )}
        </header>

        <div className="relative mt-10 grid gap-x-6 gap-y-14 md:grid-cols-3">
          {MEMBERS.map((member, index) => (
            <PromiseColumn key={member.id} member={member} year={year} games={byMember(member.id)} index={index} />
          ))}
        </div>

        {unowned.length > 0 && (
          <section aria-labelledby="unowned-title" className="relative mt-14">
            <h2 id="unowned-title" className="poster-tab mb-5 inline-block text-lg">Do grupo</h2>
            <ul className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {unowned.map((g, i) => (
                  <PromiseCard key={g.id} game={g} index={i} />
                ))}
              </AnimatePresence>
            </ul>
          </section>
        )}
      </section>

      <div className="mt-10">
        <PromiseProgress progress={progress} year={year} />
      </div>
    </>
  )
}

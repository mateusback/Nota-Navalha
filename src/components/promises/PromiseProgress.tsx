import { motion } from 'framer-motion'
import type { PromiseProgress as Progress } from '@/lib/stats'

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** "12 / 30 concluídos" plus a month-by-month rhythm of the year. */
export function PromiseProgress({ progress, year }: { progress: Progress; year: number }) {
  const max = Math.max(1, ...progress.byMonth)
  const currentMonth = new Date().getFullYear() === year ? new Date().getMonth() : 11

  return (
    <section aria-label="Progresso anual" className="surface grain grid gap-8 p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-end md:gap-14">
      <div>
        <p className="eyebrow">Concluídos</p>
        <p className="mt-3 font-serif text-6xl leading-none text-ink-100 tabular-nums">
          {progress.done}
          <span className="text-3xl text-ink-500"> / {progress.total}</span>
        </p>
        <div
          className="mt-5 h-[3px] w-56 overflow-hidden rounded-full bg-white/[0.07]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.done}
          aria-label="Promessas concluídas"
        >
          <motion.div
            className="h-full rounded-full bg-paper"
            initial={{ width: 0 }}
            animate={{ width: `${progress.ratio * 100}%` }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          />
        </div>
        <p className="mt-2 text-[13px] text-ink-500">{Math.round(progress.ratio * 100)}% do ano cumprido</p>
      </div>

      <figure>
        <figcaption className="eyebrow mb-4">Ritmo do ano</figcaption>
        <ol className="flex h-24 items-end gap-1.5 sm:gap-2.5">
          {progress.byMonth.map((count, i) => (
            <li key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${count} em ${MONTH_NAMES[i]}`}>
              <span className="sr-only">{`${count} concluídos em ${MONTH_NAMES[i]}`}</span>
              <motion.span
                aria-hidden
                className={i <= currentMonth ? 'w-full max-w-2 rounded-full bg-forest-300/70' : 'w-full max-w-2 rounded-full bg-white/[0.06]'}
                initial={{ height: 2 }}
                animate={{ height: count ? `${(count / max) * 100}%` : 2 }}
                transition={{ duration: 0.8, delay: 0.3 + i * 0.03, ease: [0.22, 1, 0.36, 1] }}
              />
              <span aria-hidden className={i === currentMonth ? 'text-[10px] text-ink-100' : 'text-[10px] text-ink-500'}>
                {MONTHS[i]}
              </span>
            </li>
          ))}
        </ol>
      </figure>
    </section>
  )
}

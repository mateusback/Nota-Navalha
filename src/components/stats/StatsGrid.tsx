import { useJournalStats } from '@/hooks/useJournalStats'
import { formatNumber } from '@/lib/format'
import { StatCard } from './StatCard'

/** The four numbers at the top of the home page. */
export function StatsGrid() {
  const year = new Date().getFullYear()
  const stats = useJournalStats(year)

  return (
    <section aria-label="Resumo" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <StatCard index={0} label="Jogos zerados" value={stats.finished} detail="Zerei + Platina" />
      <StatCard index={1} label="Horas jogadas" value={formatNumber(stats.hoursPlayed)} detail="Somando o tempo zerado" />
      <StatCard
        index={2}
        label="Promessas cumpridas"
        value={
          <>
            {stats.promisesDone}
            <span className="text-2xl text-ink-500"> / {stats.promisesTotal}</span>
          </>
        }
        detail={`Promessas de ${year}`}
      />
      <StatCard
        index={3}
        label="Média das notas"
        value={
          stats.average ? (
            <>
              {stats.average.quality}
              <span className="text-ink-400">{formatNumber(stats.average.interest)}</span>
            </>
          ) : (
            '—'
          )
        }
        detail={stats.average ? `Qualidade · interesse, ${stats.average.count} jogos` : 'Nenhum jogo no gráfico'}
      />
    </section>
  )
}

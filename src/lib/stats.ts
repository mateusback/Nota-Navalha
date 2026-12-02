import { isFinished } from '@/data/statuses'
import type { Game, Grade } from '@/types'
import { getYear } from './format'
import { positionToGrade, qualityToScore, scoreToQuality } from './grade'
import { gamePosition, type RatingView } from './ratings'

export function getGrade(game: Pick<Game, 'ratings'>, view: RatingView = 'average'): Grade | null {
  const position = gamePosition(game, view)
  return position ? positionToGrade(position) : null
}

export interface AverageGrade {
  quality: Grade['quality']
  interest: number
  count: number
}

export function averageGrade(games: Game[]): AverageGrade | null {
  const grades = games.map((g) => getGrade(g)).filter((g): g is Grade => g !== null)
  if (!grades.length) return null
  const quality = grades.reduce((sum, g) => sum + qualityToScore(g.quality), 0) / grades.length
  const interest = grades.reduce((sum, g) => sum + g.interest, 0) / grades.length
  return { quality: scoreToQuality(quality), interest, count: grades.length }
}

export interface PromiseProgress {
  done: number
  total: number
  ratio: number
  /** Finished promises per month (index 0 = January). */
  byMonth: number[]
}

export function promiseProgress(games: Game[], year: number): PromiseProgress {
  const promises = games.filter((g) => g.promise?.year === year)
  const finished = promises.filter((g) => isFinished(g.status))
  const byMonth = Array.from({ length: 12 }, () => 0)
  for (const game of finished) {
    if (game.completedAt && getYear(game.completedAt) === year) {
      byMonth[Number(game.completedAt.slice(5, 7)) - 1] += 1
    }
  }
  return {
    done: finished.length,
    total: promises.length,
    ratio: promises.length ? finished.length / promises.length : 0,
    byMonth,
  }
}

export interface JournalStats {
  finished: number
  hoursPlayed: number
  promisesDone: number
  promisesTotal: number
  average: AverageGrade | null
}

export function journalStats(games: Game[], year: number): JournalStats {
  const promises = promiseProgress(games, year)
  return {
    finished: games.filter((g) => isFinished(g.status)).length,
    hoursPlayed: games.reduce((sum, g) => sum + (g.hoursPlayed ?? 0), 0),
    promisesDone: promises.done,
    promisesTotal: promises.total,
    average: averageGrade(games),
  }
}

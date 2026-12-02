import { describe, expect, it } from 'vitest'
import { averagePosition, gamePosition, isRated, normalizeRatings } from './ratings'

describe('ratings', () => {
  const game = { ratings: { andre: { x: 0.2, y: 0.4 }, jota: { x: 0.6, y: 0.8 } } }

  it('averages the hosts that rated', () => {
    const avg = averagePosition(game.ratings)!
    expect(avg.x).toBeCloseTo(0.4)
    expect(avg.y).toBeCloseTo(0.6)
  })

  it('returns a single host position', () => {
    expect(gamePosition(game, 'jota')).toEqual({ x: 0.6, y: 0.8 })
    expect(gamePosition(game, 'falha')).toBeNull()
  })

  it('knows when nobody rated', () => {
    expect(isRated({ ratings: {} })).toBe(false)
    expect(averagePosition({})).toBeNull()
  })

  it('drops unknown hosts and clamps positions', () => {
    expect(normalizeRatings({ andre: { x: 2, y: -1 }, intruso: { x: 0.5, y: 0.5 } })).toEqual({ andre: { x: 1, y: 0 } })
  })
})

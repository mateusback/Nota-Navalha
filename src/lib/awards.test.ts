import { describe, expect, it } from 'vitest'
import type { AwardsYear } from '@/data/awards'
import { normalizeAwards, publicFavourite, scoreboard, withChoice } from './awards'

const year: AwardsYear = {
  year: 2026,
  date: '2026-12-10',
  categories: [
    { id: 'goty', name: 'GOTY', nominees: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }] },
    { id: 'art', name: 'Art', nominees: [{ id: 'a', title: 'A' }, { id: 'c', title: 'C' }] },
  ],
}

describe('awards', () => {
  it('counts hits only where a winner is set', () => {
    const state = normalizeAwards({ picks: { andre: { goty: 'a', art: 'c' }, jota: { goty: 'b' } }, winners: { goty: 'a' } })
    const rows = scoreboard(year, state, { counts: {}, mine: {} })
    expect(rows[0]).toEqual({ id: 'andre', hits: 1, picked: 2 })
    expect(rows.find((r) => r.id === 'jota')).toEqual({ id: 'jota', hits: 0, picked: 1 })
  })

  it("scores the public's favourite too", () => {
    const votes = { counts: { goty: { a: 3, b: 5 } }, mine: {} }
    expect(publicFavourite(votes, 'goty')).toEqual({ nominee: 'b', share: 5 / 8 })
    const rows = scoreboard(year, normalizeAwards({ winners: { goty: 'b' } }), votes)
    expect(rows[0]).toEqual({ id: 'public', hits: 1, picked: 1 })
  })

  it('sets and clears a choice', () => {
    expect(withChoice({ goty: 'a' }, 'goty', 'b')).toEqual({ goty: 'b' })
    expect(withChoice({ goty: 'a' }, 'goty', null)).toEqual({})
  })

  it('drops junk from storage', () => {
    expect(normalizeAwards({ picks: { intruso: { goty: 'a' }, andre: { goty: 1 } }, winners: 'x' })).toEqual({ picks: {}, winners: {}, covers: {} })
  })
})

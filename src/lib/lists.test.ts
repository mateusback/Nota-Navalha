import { describe, expect, it } from 'vitest'
import { inList, listCounts, listsAfterPromise, listsAfterRating, mergeLists, normalizeLists, withListChange } from './lists'
import type { Game } from '@/types'

const game = (lists: Game['lists']) => ({ lists }) as Game

describe('per-host lists', () => {
  it('keeps each person separate', () => {
    const g = game({ andre: { favorite: true, shelf: 'completed' }, jota: { shelf: 'wishlist' } })
    expect(inList(g, 'andre', 'favorites')).toBe(true)
    expect(inList(g, 'andre', 'completed')).toBe(true)
    expect(inList(g, 'jota', 'favorites')).toBe(false)
    expect(inList(g, 'jota', 'wishlist')).toBe(true)
    expect(inList(g, 'falha', 'backlog')).toBe(false)
  })

  it('moving between shelves replaces the shelf, favourite stays', () => {
    const lists = withListChange({ andre: { favorite: true, shelf: 'backlog' } }, 'andre', { shelf: 'completed' })
    expect(lists.andre).toEqual({ favorite: true, shelf: 'completed' })
  })

  it('drops a person with nothing left', () => {
    expect(withListChange({ jota: { shelf: 'wishlist' } }, 'jota', { shelf: undefined })).toEqual({})
  })

  it('merges lists when a game is added again from another list', () => {
    expect(mergeLists({ andre: { favorite: true } }, { andre: { shelf: 'backlog' }, jota: { shelf: 'wishlist' } })).toEqual({
      andre: { favorite: true, shelf: 'backlog' },
      jota: { shelf: 'wishlist' },
    })
  })

  it('counts per list', () => {
    const games = [game({ andre: { favorite: true, shelf: 'completed' } }), game({ andre: { shelf: 'completed' } }), game({})]
    expect(listCounts(games, 'andre')).toEqual({ favorites: 1, wishlist: 0, completed: 2, backlog: 0 })
  })

  it('ignores junk from imports', () => {
    expect(normalizeLists({ andre: { favorite: 'yes', shelf: 'played' }, intruso: { favorite: true } })).toEqual({})
  })
})

describe('automatic shelves', () => {
  const base = { lists: {}, promise: null, status: 'owned' } as unknown as Game
  it('grading puts the game on the grader’s Zerados, once', () => {
    expect(listsAfterRating({ lists: { andre: { shelf: 'backlog', favorite: true } } }, 'andre')).toEqual({ andre: { favorite: true, shelf: 'completed' } })
    expect(listsAfterRating({ lists: { andre: { shelf: 'completed' } } }, 'andre')).toBeNull()
  })
  it('a promise goes to the backlog, and to Zerados when finished', () => {
    const promise = { year: 2026, member: 'jota' as const }
    expect(listsAfterPromise({ ...base, promise })).toEqual({ jota: { shelf: 'backlog' } })
    expect(listsAfterPromise({ ...base, promise, status: 'completed', lists: { jota: { shelf: 'backlog' } } })).toEqual({ jota: { shelf: 'completed' } })
    expect(listsAfterPromise({ ...base, promise, lists: { jota: { shelf: 'wishlist' } } })).toBeNull()
    expect(listsAfterPromise(base)).toBeNull()
  })
})

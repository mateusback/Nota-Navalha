import type { Page } from '@playwright/test'

export const GAME_ID = 'e2e00000-0000-4000-8000-000000000001'

/** Opens the site with a known journal in the browser's storage. */
export async function seed(page: Page, games: Record<string, unknown>[], votes: Record<string, unknown> = {}) {
  await page.goto('/')
  await page.evaluate(
    ([g, v]) => {
      localStorage.clear()
      localStorage.setItem('falha:journal-v2', JSON.stringify({ games: Object.fromEntries(g.map((x) => [x.id, x])), history: [] }))
      localStorage.setItem('falha:votes', JSON.stringify(v))
    },
    [games, votes] as const,
  )
  // The journal is read once when the app starts; route changes are hash-only.
  await page.reload()
}

export function game(overrides: Record<string, unknown> = {}) {
  const now = new Date().toISOString()
  return {
    id: GAME_ID,
    title: 'Hollow Knight',
    status: 'completed',
    ratings: {},
    source: 'manual',
    platforms: [],
    developers: [],
    publishers: [],
    genres: [],
    screenshots: [],
    tags: [],
    favorite: false,
    lists: {},
    promise: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

/** What is stored for a game right now. */
export async function stored(page: Page, id = GAME_ID) {
  return page.evaluate((gameId) => JSON.parse(localStorage.getItem('falha:journal-v2')!).games[gameId], id)
}

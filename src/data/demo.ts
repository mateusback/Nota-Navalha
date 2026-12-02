import type { Game, GameStatus, HostRatings, PromiseInfo } from '@/types'

/** Sample journal for trying the site locally (`npm run dev`, Ajustes → Dados de exemplo). */
export function demoGames(): Game[] {
  const year = new Date().getFullYear()
  let n = 0
  const make = (
    title: string,
    status: GameStatus,
    ratings: HostRatings = {},
    promise: Omit<PromiseInfo, 'year'> | null = null,
  ): Game => {
    const at = new Date(Date.now() - ++n * 3_600_000).toISOString()
    return {
      id: `de000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
      title,
      status,
      ratings,
      source: 'manual',
      platforms: ['PC'],
      developers: [],
      publishers: [],
      genres: [],
      screenshots: [],
      tags: ['exemplo'],
      favorite: false,
      promise: promise ? { year, ...promise } : null,
      createdAt: at,
      updatedAt: at,
    }
  }

  return [
    make('Hollow Knight', 'platinum', { jota: { x: 0.75, y: 0.05 }, andre: { x: 0.85, y: 0.25 } }),
    make('Persona 3 Reload', 'completed', { jota: { x: 0.85, y: 0.05 } }),
    make('Sifu', 'completed', { jota: { x: 0.65, y: 0.15 }, falha: { x: 0.72, y: 0.18 } }),
    make('Rematch', 'playing'),
    make('Jedi: Fallen Order', 'playing', {}, { member: 'andre', pick: 'recommended', recommendedBy: 'jota' }),
    make('Code Vein', 'completed', {}, { member: 'andre', pick: 'recommended', recommendedBy: 'falha' }),
    make("Majora's Mask", 'owned', {}, { member: 'andre', pick: 'dice' }),
    make('Jusant', 'completed', {}, { member: 'jota', pick: 'recommended', recommendedBy: 'andre' }),
    make('Hollow Knight: Silksong', 'playing', {}, { member: 'jota', pick: 'recommended', recommendedBy: 'falha' }),
    make('The Last of Us Part I', 'owned', {}, { member: 'jota', pick: 'dice' }),
    make("Baldur's Gate 3", 'playing', {}, { member: 'falha', pick: 'recommended', recommendedBy: 'andre' }),
    make('Prince of Persia: The Lost Crown', 'wishlist', {}, { member: 'falha', pick: 'recommended', recommendedBy: 'jota' }),
    make('BioShock', 'owned', {}, { member: 'falha', pick: 'dice' }),
  ]
}

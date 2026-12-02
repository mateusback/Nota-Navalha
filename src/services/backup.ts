import { normalizeGame } from '@/lib/game'
import type { Game, HistoryEntry, JournalSnapshot } from '@/types'

export const SNAPSHOT_VERSION = 1

export function createSnapshot(games: Game[], history: HistoryEntry[]): JournalSnapshot {
  return {
    app: 'falha-game-journal',
    version: SNAPSHOT_VERSION,
    exportedAt: new Date().toISOString(),
    games,
    history,
  }
}

export function downloadSnapshot(snapshot: JournalSnapshot): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `falha-journal-${snapshot.exportedAt.slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

export class BackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupError'
  }
}

export async function readSnapshot(file: File): Promise<JournalSnapshot> {
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new BackupError('O arquivo não é um JSON válido.')
  }
  const raw = data as Partial<JournalSnapshot>
  if (!raw || raw.app !== 'falha-game-journal' || !Array.isArray(raw.games)) {
    throw new BackupError('Esse arquivo não é um backup do Falha Game Journal.')
  }
  return {
    app: 'falha-game-journal',
    version: SNAPSHOT_VERSION,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : new Date().toISOString(),
    games: raw.games.map((g) => normalizeGame(g as unknown as Record<string, unknown>)),
    history: Array.isArray(raw.history) ? raw.history : [],
  }
}

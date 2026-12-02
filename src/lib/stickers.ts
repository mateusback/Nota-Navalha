import { BOARD_SIZE } from '@/data/board'
import type { MemberId } from '@/data/members'
import type { BoardPosition, HostRatings } from '@/types'
import { formatGrade, gradeToPosition, positionToGrade } from './grade'
import { ratingEntries } from './ratings'

export interface StickerPlacement {
  member: MemberId
  /** The stored grade position. */
  position: BoardPosition
  /** Where the sticker is drawn (moved apart when it shares a cell). */
  display: BoardPosition
  /** 1 when alone in its cell, smaller when sharing. */
  scale: number
}

const CELL = 1 / BOARD_SIZE

/** Offsets inside a cell, in cell units, for 2 and 3 stickers sharing it. */
const CLUSTERS: Record<number, [number, number][]> = {
  2: [
    [-0.25, 0],
    [0.25, 0],
  ],
  3: [
    [-0.25, -0.21],
    [0.25, -0.21],
    [0, 0.23],
  ],
}

/**
 * Lays the hosts' stickers out on the board, centred in their cell. Stickers
 * that share a cell (same grade) shrink and sit side by side, so no face hides
 * another.
 */
export function layoutStickers(ratings: HostRatings): StickerPlacement[] {
  const groups = new Map<string, [MemberId, BoardPosition][]>()
  for (const entry of ratingEntries(ratings)) {
    const key = formatGrade(positionToGrade(entry[1]))
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }

  const out: StickerPlacement[] = []
  for (const group of groups.values()) {
    if (group.length === 1) {
      const [member, position] = group[0]
      out.push({ member, position, display: gradeToPosition(positionToGrade(position)), scale: 1 })
      continue
    }
    const offsets = CLUSTERS[group.length] ?? CLUSTERS[3]
    const scale = group.length === 2 ? 0.5 : 0.44
    const [, first] = group[0]
    const col = Math.min(BOARD_SIZE - 1, Math.floor(first.x * BOARD_SIZE))
    const row = Math.min(BOARD_SIZE - 1, Math.floor(first.y * BOARD_SIZE))
    const centre = { x: (col + 0.5) * CELL, y: (row + 0.5) * CELL }
    group.forEach(([member, position], i) => {
      const [dx, dy] = offsets[i % offsets.length]
      out.push({ member, position, display: { x: centre.x + dx * CELL, y: centre.y + dy * CELL }, scale })
    })
  }
  return out
}

import { BOARD_SIZE } from "@/data/board";
import type { MemberId } from "@/data/members";
import type { BoardPosition, HostRatings } from "@/types";
import { formatGrade, gradeToPosition, positionToGrade } from "./grade";
import { ratingEntries } from "./ratings";

/** The public's most voted cell is laid out like a fourth sticker. */
export type StickerId = MemberId | "public";

export interface StickerPlacement {
  member: StickerId;
  /** The stored grade position. */
  position: BoardPosition;
  /** Where the sticker is drawn (moved apart when it shares a cell). */
  display: BoardPosition;
  /** 1 when alone in its cell, smaller when sharing. */
  scale: number;
}

const CELL = 1 / BOARD_SIZE;

/** Offsets inside a cell, in cell units, for 2, 3 and 4 stickers sharing it. */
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
  4: [
    [-0.25, -0.24],
    [0.25, -0.24],
    [-0.25, 0.24],
    [0.25, 0.24],
  ],
};
const SCALES: Record<number, number> = { 2: 0.5, 3: 0.44, 4: 0.42 };

function cellCentre(p: BoardPosition): BoardPosition {
  const col = Math.min(BOARD_SIZE - 1, Math.floor(p.x * BOARD_SIZE));
  const row = Math.min(BOARD_SIZE - 1, Math.floor(p.y * BOARD_SIZE));
  return { x: (col + 0.5) * CELL, y: (row + 0.5) * CELL };
}

/**
 * Lays the hosts' stickers out on the board, centred in their cell. Stickers
 * that share a cell (same grade) shrink and sit side by side, so no face hides
 * another. `publicVote` (the most voted cell) joins in, always last in its cell.
 */
export function layoutStickers(
  ratings: HostRatings,
  publicVote?: BoardPosition | null,
): StickerPlacement[] {
  const groups = new Map<string, [StickerId, BoardPosition][]>();
  const entries: [StickerId, BoardPosition][] = ratingEntries(ratings);
  if (publicVote) entries.push(["public", publicVote]);
  for (const entry of entries) {
    const key = formatGrade(positionToGrade(entry[1]));
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }

  const out: StickerPlacement[] = [];
  for (const group of groups.values()) {
    if (group.length === 1) {
      const [member, position] = group[0];
      out.push({
        member,
        position,
        display: gradeToPosition(positionToGrade(position)),
        scale: 1,
      });
      continue;
    }
    const publicIndex = group.findIndex(([id]) => id === "public");
    if (publicIndex >= 0) {
      // Hosts in a row on top, the public's "? 64%" pill centred below: nothing covers the share.
      const hosts = group.filter(([id]) => id !== "public");
      const xs =
        hosts.length === 1
          ? [0]
          : hosts.length === 2
            ? [-0.22, 0.22]
            : [-0.3, 0, 0.3];
      const centre = cellCentre(group[0][1]);
      hosts.forEach(([member, position], i) =>
        out.push({
          member,
          position,
          display: {
            x: centre.x + (xs[i] ?? 0) * CELL,
            y: centre.y - 0.19 * CELL,
          },
          scale: hosts.length >= 3 ? 0.4 : 0.48,
        }),
      );
      const [, position] = group[publicIndex];
      out.push({
        member: "public",
        position,
        display: { x: centre.x, y: centre.y + 0.27 * CELL },
        scale: 0.44,
      });
      continue;
    }
    const offsets = CLUSTERS[group.length] ?? CLUSTERS[4];
    const scale = SCALES[group.length] ?? SCALES[4];
    const centre = cellCentre(group[0][1]);
    group.forEach(([member, position], i) => {
      const [dx, dy] = offsets[i % offsets.length];
      out.push({
        member,
        position,
        display: { x: centre.x + dx * CELL, y: centre.y + dy * CELL },
        scale,
      });
    });
  }
  return out;
}

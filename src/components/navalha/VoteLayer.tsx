import { AnimatePresence, motion } from "framer-motion";
import { BOARD_SIZE } from "@/data/board";
import { type TopCell } from "@/hooks/useVotes";
import { formatGrade, positionToGrade } from "@/lib/grade";
import type { StickerPlacement } from "@/lib/stickers";
import type { VoteSummary } from "@/types";
import { BOARD_STICKER } from "./BoardAvatar";

const pct = (share: number) =>
  `${(share * 100).toFixed(share < 0.1 && share > 0 ? 1 : 0)}%`;

interface VoteLayerProps {
  summary: VoteSummary;
  top: TopCell | null;
  /** Where the public's sticker is drawn (it shares cells with the hosts like any sticker). */
  placement: StickerPlacement | null;
  showPercent: boolean;
}

/**
 * The public's opinion on the board, drawn so the hosts' stickers never hide it:
 * - the most voted cell is a "?" sticker laid out with the hosts (smaller when it shares a cell),
 *   with its share on a badge that always sits on top;
 * - the % map writes each cell's share in its corner, away from the stickers in the middle;
 * - your own vote outlines its cell instead of a dot that a sticker could cover.
 */
export function VoteLayer({
  summary,
  top,
  placement,
  showPercent,
}: VoteLayerProps) {
  const size = 100 / BOARD_SIZE;
  const maxCount = Math.max(1, ...summary.cells.map((c) => c.count));
  const mine = summary.mine;
  const mineCell = mine
    ? {
        col: Math.min(BOARD_SIZE - 1, Math.floor(mine.x * BOARD_SIZE)),
        row: Math.min(BOARD_SIZE - 1, Math.floor(mine.y * BOARD_SIZE)),
      }
    : null;

  return (
    <>
      <AnimatePresence>
        {showPercent &&
          summary.cells.map((cell) => (
            <motion.div
              key={`${cell.row}:${cell.col}`}
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute"
              style={{
                left: `${cell.col * size}%`,
                top: `${cell.row * size}%`,
                width: `${size}%`,
                height: `${size}%`,
                backgroundColor: `rgb(59 132 103 / ${0.12 + (cell.count / maxCount) * 0.45})`,
              }}
            >
              {!(top && cell.row === top.row && cell.col === top.col) && (
                <span className="absolute right-[7%] bottom-[5%] text-[clamp(8px,1.7cqw,11px)] leading-none font-semibold text-ink-100 tabular-nums">
                  {pct(cell.count / summary.total)}
                </span>
              )}
            </motion.div>
          ))}
      </AnimatePresence>

      {mineCell && (
        <motion.div
          key={`${mineCell.row}:${mineCell.col}`}
          aria-hidden
          className="pointer-events-none absolute z-[3] p-[0.35%]"
          style={{
            left: `${mineCell.col * size}%`,
            top: `${mineCell.row * size}%`,
            width: `${size}%`,
            height: `${size}%`,
          }}
          initial={{ scale: 1.35, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 22 }}
        >
          <span className="block size-full rounded-[3px] border-2 border-dashed border-forest-300/90" />
          <span className="absolute -top-[0.9em] right-[6%] rounded-full bg-forest-300 px-1.5 text-[clamp(7px,1.5cqw,10px)] leading-[1.5] font-bold tracking-wide text-ink-950 uppercase">
            você
          </span>
        </motion.div>
      )}

      {top && placement && (
        <PublicSticker summary={summary} top={top} placement={placement} />
      )}
    </>
  );
}

function PublicSticker({
  summary,
  top,
  placement,
}: {
  summary: VoteSummary;
  top: TopCell;
  placement: StickerPlacement;
}) {
  const size =
    placement.scale === 1
      ? BOARD_STICKER
      : `max(14px, calc(9.5cqw * ${placement.scale}))`;
  const grade = formatGrade(positionToGrade(placement.position));
  const label = `Público: ${grade}, ${pct(top.share)} de ${summary.total} ${summary.total === 1 ? "voto" : "votos"}`;

  return (
    <motion.div
      className="group pointer-events-auto absolute z-10 -translate-x-1/2 -translate-y-1/2 hover:z-30"
      initial={false}
      animate={{
        left: `${placement.display.x * 100}%`,
        top: `${placement.display.y * 100}%`,
      }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      role="img"
      aria-label={label}
      title={label}
    >
      {placement.scale < 1 ? (
        // Sharing a cell: one pill, "?" and the share together, under the hosts' row.
        <motion.span
          key={`${top.row}:${top.col}`}
          className="flex items-center gap-[0.25em] rounded-full border-2 border-paper bg-forest-800 px-[0.45em] leading-none whitespace-nowrap text-paper shadow-[0_6px_14px_-4px_rgb(0_0_0/0.8)]"
          style={{ height: size, fontSize: `max(9px, calc(${size} * 0.5))` }}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 16 }}
        >
          <span className="font-serif">?</span>
          <span className="font-bold tabular-nums">{pct(top.share)}</span>
        </motion.span>
      ) : (
        <>
          <motion.span
            key={`${top.row}:${top.col}`}
            className="flex items-center justify-center rounded-full border-[3px] border-paper bg-forest-800 font-serif leading-none text-paper shadow-[0_6px_14px_-4px_rgb(0_0_0/0.8)]"
            style={{
              width: size,
              height: size,
              fontSize: `calc(${size} * 0.52)`,
            }}
            initial={{ scale: 0.4, opacity: 0, rotate: -20 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 16 }}
          >
            ?
          </motion.span>
          {/* The share rides on the sticker's corner, above any neighbour. */}
          <span className="absolute -right-[0.9em] -bottom-[0.35em] z-10 rounded-full border border-ink-950/40 bg-paper px-[0.45em] text-[clamp(8px,1.6cqw,11px)] leading-[1.45] font-bold text-ink-950 tabular-nums shadow-md">
            {pct(top.share)}
          </span>
        </>
      )}
      <span className="poster-tab pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-sm text-[11px] whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100">
        Público · {grade} · {summary.total}{" "}
        {summary.total === 1 ? "voto" : "votos"}
      </span>
    </motion.div>
  );
}

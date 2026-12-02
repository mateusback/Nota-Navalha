import { BOARD_SIZE } from '@/data/board'
import { QUALITY_LETTERS, type BoardPosition, type Grade, type QualityLetter } from '@/types'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Keeps a position inside the board (cards are centred on their position). */
export function clampPosition(position: BoardPosition): BoardPosition {
  return { x: clamp(position.x, 0, 1), y: clamp(position.y, 0, 1) }
}

export function positionToGrade(position: BoardPosition): Grade {
  const { x, y } = clampPosition(position)
  const column = clamp(Math.floor(x * BOARD_SIZE), 0, BOARD_SIZE - 1)
  const row = clamp(Math.floor(y * BOARD_SIZE), 0, BOARD_SIZE - 1)
  return { quality: QUALITY_LETTERS[row], interest: column + 1 }
}

/** Centre of the cell that represents a grade. */
export function gradeToPosition(grade: Grade): BoardPosition {
  const row = QUALITY_LETTERS.indexOf(grade.quality)
  return { x: (grade.interest - 0.5) / BOARD_SIZE, y: (row + 0.5) / BOARD_SIZE }
}

export function formatGrade(grade: Grade): string {
  return `${grade.quality}${grade.interest}`
}

/** A = 10 … J = 1, so quality can be averaged with interest. */
export function qualityToScore(letter: QualityLetter): number {
  return BOARD_SIZE - QUALITY_LETTERS.indexOf(letter)
}

export function scoreToQuality(score: number): QualityLetter {
  const index = clamp(Math.round(BOARD_SIZE - score), 0, BOARD_SIZE - 1)
  return QUALITY_LETTERS[index]
}

/** Moves a grade one cell, used for keyboard navigation on the board. */
export function stepGrade(grade: Grade, dx: number, dy: number): Grade {
  const row = clamp(QUALITY_LETTERS.indexOf(grade.quality) + dy, 0, BOARD_SIZE - 1)
  return { quality: QUALITY_LETTERS[row], interest: clamp(grade.interest + dx, 1, BOARD_SIZE) }
}

/** Single number used for sorting ("best first"). */
export function gradeSortValue(grade: Grade): number {
  return qualityToScore(grade.quality) * 100 + grade.interest
}

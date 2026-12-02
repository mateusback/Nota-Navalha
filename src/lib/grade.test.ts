import { describe, expect, it } from 'vitest'
import {
  formatGrade,
  gradeToPosition,
  positionToGrade,
  qualityToScore,
  scoreToQuality,
  stepGrade,
} from './grade'

describe('grade', () => {
  it('maps the top-right corner to A10', () => {
    expect(formatGrade(positionToGrade({ x: 0.99, y: 0.01 }))).toBe('A10')
  })

  it('maps the bottom-left corner to J1', () => {
    expect(formatGrade(positionToGrade({ x: 0, y: 1 }))).toBe('J1')
  })

  it('round-trips grade → position → grade', () => {
    const grade = { quality: 'C', interest: 7 } as const
    expect(positionToGrade(gradeToPosition(grade))).toEqual(grade)
  })

  it('clamps positions outside the board', () => {
    expect(positionToGrade({ x: 3, y: -2 })).toEqual({ quality: 'A', interest: 10 })
  })

  it('converts quality to a score and back', () => {
    expect(qualityToScore('A')).toBe(10)
    expect(qualityToScore('J')).toBe(1)
    expect(scoreToQuality(7.6)).toBe('C')
  })

  it('steps inside the bounds', () => {
    expect(stepGrade({ quality: 'A', interest: 10 }, 1, -1)).toEqual({ quality: 'A', interest: 10 })
    expect(stepGrade({ quality: 'A', interest: 5 }, -1, 1)).toEqual({ quality: 'B', interest: 4 })
  })
})

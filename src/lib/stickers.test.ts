import { describe, expect, it } from 'vitest'
import { layoutStickers } from './stickers'

describe('layoutStickers', () => {
  it('centres a lone sticker in its cell', () => {
    const [only] = layoutStickers({ andre: { x: 0.83, y: 0.27 } })
    expect(only.display.x).toBeCloseTo(0.85, 5)
    expect(only.display.y).toBeCloseTo(0.25, 5)
    expect(only.scale).toBe(1)
  })

  it('shrinks stickers sharing a cell and sets them side by side inside it', () => {
    const placed = layoutStickers({ andre: { x: 0.81, y: 0.21 }, falha: { x: 0.88, y: 0.29 } })
    expect(placed).toHaveLength(2)
    for (const p of placed) {
      expect(p.scale).toBeLessThan(1)
      // Still inside cell C9 (x 0.8–0.9, y 0.2–0.3).
      expect(p.display.x).toBeGreaterThan(0.8)
      expect(p.display.x).toBeLessThan(0.9)
      expect(p.display.y).toBeCloseTo(0.25, 5)
    }
    expect(placed[0].display.x).not.toBeCloseTo(placed[1].display.x, 3)
  })

  it('leaves stickers in different cells alone', () => {
    const placed = layoutStickers({ andre: { x: 0.15, y: 0.15 }, jota: { x: 0.85, y: 0.85 } })
    expect(placed.every((p) => p.scale === 1)).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { getYear, normalizeText, toRoman } from './format'

describe('format', () => {
  it('writes years in roman numerals', () => {
    expect(toRoman(2026)).toBe('MMXXVI')
    expect(toRoman(1999)).toBe('MCMXCIX')
  })

  it('reads the year of an ISO date without timezone drift', () => {
    expect(getYear('2024-01-01')).toBe(2024)
  })

  it('normalises accents for search', () => {
    expect(normalizeText('  Pokémon Ação ')).toBe('pokemon acao')
  })
})

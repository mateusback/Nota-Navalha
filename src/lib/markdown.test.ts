import { describe, expect, it } from 'vitest'
import { countWords, prefixLines, wrapSelection } from './markdown'

describe('markdown helpers', () => {
  it('wraps the selection', () => {
    const out = wrapSelection({ value: 'um dois', selectionStart: 3, selectionEnd: 7 }, '**')
    expect(out.value).toBe('um **dois**')
    expect(out.value.slice(out.selectionStart, out.selectionEnd)).toBe('dois')
  })

  it('inserts a placeholder when nothing is selected', () => {
    expect(wrapSelection({ value: '', selectionStart: 0, selectionEnd: 0 }, '_').value).toBe('_texto_')
  })

  it('prefixes every selected line', () => {
    const out = prefixLines({ value: 'a\nb\nc', selectionStart: 0, selectionEnd: 3 }, '> ')
    expect(out.value).toBe('> a\n> b\nc')
  })

  it('counts words', () => {
    expect(countWords('  uma review   curta ')).toBe(3)
  })
})

export interface TextEdit {
  value: string
  selectionStart: number
  selectionEnd: number
}

/** Wraps the selection (or a placeholder) with markdown markers, e.g. **bold**. */
export function wrapSelection(edit: TextEdit, before: string, after = before, placeholder = 'texto'): TextEdit {
  const { value, selectionStart: s, selectionEnd: e } = edit
  const selected = value.slice(s, e) || placeholder
  return {
    value: value.slice(0, s) + before + selected + after + value.slice(e),
    selectionStart: s + before.length,
    selectionEnd: s + before.length + selected.length,
  }
}

/** Prefixes every line touched by the selection, e.g. "> " or "- ". */
export function prefixLines(edit: TextEdit, prefix: string): TextEdit {
  const { value, selectionStart: s, selectionEnd: e } = edit
  const lineStart = value.lastIndexOf('\n', s - 1) + 1
  const block = value.slice(lineStart, e)
  const prefixed = block
    .split('\n')
    .map((line) => prefix + line)
    .join('\n')
  return {
    value: value.slice(0, lineStart) + prefixed + value.slice(e),
    selectionStart: s + prefix.length,
    selectionEnd: e + prefixed.length - block.length,
  }
}

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0
}

/**
 * Markdown as plain paragraphs, for places that cannot render it (the review
 * image). Drops images, keeps link text, strips list/heading/quote markers.
 */
export function plainParagraphs(markdown: string): string[] {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .replace(/^\s*(?:#{1,6}|>+|[-*+]|\d+\.)\s+/gm, '')
        .replace(/(\*\*|__|\*|_|~~|`)(.+?)\1/g, '$2')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
}

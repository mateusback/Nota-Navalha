import { useEffect, useRef } from 'react'

export interface Hotkey {
  /** e.g. "k", "?", "n", "1". Compared case-insensitively against `event.key`. */
  key: string
  /** Ctrl on Windows/Linux, ⌘ on macOS. */
  mod?: boolean
  /** Fire even while typing in a field. */
  allowInInputs?: boolean
  handler: (event: KeyboardEvent) => void
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

export function useHotkeys(hotkeys: Hotkey[], enabled = true): void {
  const ref = useRef(hotkeys)
  ref.current = hotkeys

  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey
      for (const hk of ref.current) {
        if (event.key.toLowerCase() !== hk.key.toLowerCase()) continue
        if (Boolean(hk.mod) !== mod || event.altKey) continue
        if (!hk.allowInInputs && isTypingTarget(event.target)) continue
        event.preventDefault()
        hk.handler(event)
        return
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled])
}

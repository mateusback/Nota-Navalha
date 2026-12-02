import type { Ref, RefCallback } from 'react'

/** Lets one element feed several refs (e.g. a forwarded ref and dnd-kit's). */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    }
  }
}

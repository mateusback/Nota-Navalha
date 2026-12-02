import type { ReactNode } from 'react'
import { useCanEdit } from '@/store/useEditorStore'

/** Renders its children only for editors (always in local mode). */
export function EditOnly({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  return <>{useCanEdit() ? children : fallback}</>
}

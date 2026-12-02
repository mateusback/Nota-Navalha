import { cn } from '@/lib/cn'
import { formatGrade } from '@/lib/grade'
import type { Grade } from '@/types'

interface GradeMarkProps {
  grade: Grade | null
  size?: 'sm' | 'md' | 'xl'
  className?: string
}

const SIZES = { sm: 'text-sm', md: 'text-2xl', xl: 'text-7xl sm:text-8xl' }

/** The Nota Navalha as typography: "A9". */
export function GradeMark({ grade, size = 'md', className }: GradeMarkProps) {
  if (!grade) {
    return <span className={cn('font-serif text-ink-600', SIZES[size], className)} aria-label="Sem nota">—</span>
  }
  return (
    <span
      className={cn('font-serif leading-none text-ink-100 tabular-nums', SIZES[size], className)}
      aria-label={`Nota ${formatGrade(grade)}: qualidade ${grade.quality}, interesse ${grade.interest}`}
    >
      {grade.quality}
      <span className="text-ink-400">{grade.interest}</span>
    </span>
  )
}

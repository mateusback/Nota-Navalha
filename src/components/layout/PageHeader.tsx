import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface PageHeaderProps {
  eyebrow?: string
  title: ReactNode
  /** Small line next to the title, e.g. the roman year. */
  suffix?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}

/** Editorial page opening: large serif title, quiet supporting copy. */
export function PageHeader({ eyebrow, title, suffix, description, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('flex flex-col gap-6 pt-12 pb-10 sm:pt-16 md:flex-row md:items-end md:justify-between', className)}>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
        <div className="flex flex-wrap items-end gap-x-5 gap-y-1">
          <h1 className="text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">{title}</h1>
          {suffix && <span className="pb-1.5 text-xl font-light tracking-[0.2em] text-ink-400 sm:text-2xl">{suffix}</span>}
        </div>
        {description && <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-400">{description}</p>}
      </motion.div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

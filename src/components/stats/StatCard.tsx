import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: ReactNode
  detail?: ReactNode
  index?: number
}

export function StatCard({ label, value, detail, index = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1 + index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="surface grain flex min-h-40 flex-col justify-between p-6"
    >
      <p className="eyebrow">{label}</p>
      <div>
        <p className="font-serif text-5xl leading-none text-ink-100 tabular-nums">{value}</p>
        {detail && <p className="mt-2 text-[13px] text-ink-500">{detail}</p>}
      </div>
    </motion.div>
  )
}

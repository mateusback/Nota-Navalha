import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { toRoman } from '@/lib/format'

interface YearSwitcherProps {
  year: number
  /** Years that already have promises, shown as dots. */
  years: number[]
  onChange: (year: number) => void
}

/** ‹ MMXXVI › : steps through the years, any year, past or next. The numeral slides in the direction of travel. */
export function YearSwitcher({ year, years, onChange }: YearSwitcherProps) {
  const direction = useRef(1)
  const go = (delta: number) => {
    direction.current = delta
    onChange(year + delta)
  }
  const current = new Date().getFullYear()

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => go(-1)}
        aria-label={`Ano anterior (${year - 1})`}
        className="flex size-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white/50 hover:bg-white/10"
      >
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <div className="relative h-[1.15em] w-[5.2em] overflow-hidden text-center font-[family-name:var(--font-display)] text-[clamp(18px,2.6vw,30px)] font-light tracking-[0.12em] text-white/85">
        <AnimatePresence initial={false} custom={direction.current} mode="popLayout">
          <motion.p
            key={year}
            custom={direction.current}
            variants={{
              enter: (d: number) => ({ y: d > 0 ? '100%' : '-100%', opacity: 0 }),
              center: { y: 0, opacity: 1 },
              exit: (d: number) => ({ y: d > 0 ? '-100%' : '100%', opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            aria-live="polite"
            title={String(year)}
          >
            {toRoman(year)}
          </motion.p>
        </AnimatePresence>
      </div>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label={`Próximo ano (${year + 1})`}
        className="flex size-10 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white/50 hover:bg-white/10"
      >
        <ChevronRight className="size-5" aria-hidden />
      </button>
      <div className="ml-2 flex flex-col text-[11px] leading-tight text-white/60">
        <span className="font-medium text-white/90 tabular-nums">{year}</span>
        {year !== current ? (
          <button type="button" onClick={() => go(current - year)} className="text-left underline-offset-2 hover:text-white hover:underline">
            voltar para {current}
          </button>
        ) : (
          <span>{years.length > 1 ? `${years.length} anos com promessas` : 'ano atual'}</span>
        )}
      </div>
    </div>
  )
}

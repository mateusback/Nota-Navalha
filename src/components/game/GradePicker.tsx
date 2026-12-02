import { BOARD_SIZE } from '@/data/board'
import { cn } from '@/lib/cn'
import { QUALITY_LETTERS, type Grade } from '@/types'

interface GradePickerProps {
  value: Grade | null
  onChange: (grade: Grade | null) => void
  removeLabel?: string
}

const INTERESTS = Array.from({ length: BOARD_SIZE }, (_, i) => i + 1)

function Scale<T extends string | number>({
  label,
  hint,
  items,
  value,
  onSelect,
}: {
  label: string
  hint: string
  items: readonly T[]
  value: T | undefined
  onSelect: (v: T) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 flex w-full justify-between text-xs font-medium text-ink-400">
        {label} <span className="font-normal text-ink-500">{hint}</span>
      </legend>
      <div className="grid grid-cols-10 gap-1">
        {items.map((item) => {
          const active = item === value
          return (
            <button
              key={item}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(item)}
              className={cn(
                'h-9 rounded-lg border text-sm tabular-nums transition-colors duration-150',
                active
                  ? 'border-paper bg-paper font-medium text-ink-950'
                  : 'border-white/[0.07] bg-ink-850 text-ink-300 hover:border-white/20 hover:text-ink-100',
              )}
            >
              {item}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Precise, keyboard-friendly alternative to clicking or dragging on the board. */
export function GradePicker({ value, onChange, removeLabel = 'Remover nota' }: GradePickerProps) {
  const current = value ?? { quality: 'E', interest: 5 }
  return (
    <div className="space-y-4">
      <Scale
        label="Qualidade"
        hint="A bom · J ruim"
        items={QUALITY_LETTERS}
        value={value?.quality}
        onSelect={(quality) => onChange({ ...current, quality })}
      />
      <Scale
        label="Interesse"
        hint="1 desinteressante · 10 interessante"
        items={INTERESTS}
        value={value?.interest}
        onSelect={(interest) => onChange({ ...current, interest })}
      />
      {value && (
        <button type="button" onClick={() => onChange(null)} className="text-xs text-ink-500 underline-offset-4 hover:text-ink-200 hover:underline">
          {removeLabel}
        </button>
      )}
    </div>
  )
}

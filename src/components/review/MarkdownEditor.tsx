import { Bold, Heading2, Italic, Link2, List, Quote } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Button, IconButton, Segmented } from '@/components/ui'
import { countWords, prefixLines, wrapSelection, type TextEdit } from '@/lib/markdown'
import { MarkdownView } from './MarkdownView'

interface MarkdownEditorProps {
  initialValue: string
  onSave: (value: string) => void
  onCancel: () => void
}

type Mode = 'write' | 'preview'

interface ToolbarAction {
  label: string
  icon: ReactNode
  apply: (edit: TextEdit) => TextEdit
}

const ACTIONS: ToolbarAction[] = [
  { label: 'Negrito (Ctrl+B)', icon: <Bold />, apply: (e) => wrapSelection(e, '**') },
  { label: 'Itálico (Ctrl+I)', icon: <Italic />, apply: (e) => wrapSelection(e, '_') },
  { label: 'Título', icon: <Heading2 />, apply: (e) => prefixLines(e, '## ') },
  { label: 'Citação', icon: <Quote />, apply: (e) => prefixLines(e, '> ') },
  { label: 'Lista', icon: <List />, apply: (e) => prefixLines(e, '- ') },
  { label: 'Link', icon: <Link2 />, apply: (e) => wrapSelection(e, '[', '](https://)', 'link') },
]

/** Plain-textarea markdown editor: write / preview on small screens, side by side on large ones. */
export function MarkdownEditor({ initialValue, onSave, onCancel }: MarkdownEditorProps) {
  const [value, setValue] = useState(initialValue)
  const [mode, setMode] = useState<Mode>('write')
  const ref = useRef<HTMLTextAreaElement>(null)

  const apply = (action: ToolbarAction['apply']) => {
    const el = ref.current
    if (!el) return
    const next = action({ value, selectionStart: el.selectionStart, selectionEnd: el.selectionEnd })
    setValue(next.value)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(next.selectionStart, next.selectionEnd)
    })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.ctrlKey || event.metaKey)) return
    const key = event.key.toLowerCase()
    if (key === 'b') apply(ACTIONS[0].apply)
    else if (key === 'i') apply(ACTIONS[1].apply)
    else if (key === 's' || key === 'enter') onSave(value)
    else return
    event.preventDefault()
  }

  return (
    <div className="surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
        <div className="flex items-center gap-0.5" role="toolbar" aria-label="Formatação">
          {ACTIONS.map((action) => (
            <IconButton
              key={action.label}
              label={action.label}
              icon={action.icon}
              size="sm"
              onClick={() => apply(action.apply)}
              disabled={mode === 'preview'}
            />
          ))}
        </div>
        <Segmented
          label="Modo do editor"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'write', label: 'Escrever' },
            { value: 'preview', label: 'Visualizar' },
          ]}
          className="lg:hidden"
        />
      </div>

      <div className="grid lg:grid-cols-2">
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Review em markdown"
          placeholder={'## O que ficou\n\nEscreva sua review. Markdown funciona: **negrito**, _itálico_, > citações…'}
          className={`min-h-[420px] resize-y bg-transparent p-6 font-mono text-[14px] leading-7 text-ink-200 placeholder:text-ink-600 focus:outline-none lg:block lg:border-r lg:border-white/[0.06] ${mode === 'write' ? 'block' : 'hidden'}`}
          autoFocus
        />
        <div className={`min-h-[420px] overflow-y-auto p-6 lg:block ${mode === 'preview' ? 'block' : 'hidden'}`} aria-label="Pré-visualização">
          {value.trim() ? <MarkdownView source={value} /> : <p className="text-sm text-ink-600">A pré-visualização aparece aqui.</p>}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3">
        <span className="text-xs text-ink-500 tabular-nums">{countWords(value)} palavras · Ctrl+S salva</span>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancelar</Button>
          <Button variant="primary" size="sm" onClick={() => onSave(value)}>Salvar review</Button>
        </div>
      </div>
    </div>
  )
}

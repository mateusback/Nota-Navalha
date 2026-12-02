import { ArrowRight, CornerDownLeft, Plus, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Cover, Kbd, Modal, StatusDot } from '@/components/ui'
import { NAV_ITEMS } from '@/data/navigation'
import { useGames } from '@/hooks/useGames'
import { cn } from '@/lib/cn'
import { matchesQuery } from '@/lib/filters'
import { normalizeText } from '@/lib/format'
import { useCanEdit } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'

interface CommandItem {
  id: string
  group: 'Jogos' | 'Ações' | 'Páginas'
  label: string
  hint?: string
  icon: ReactNode
  run: () => void
}

const MAX_GAMES = 7

/** Ctrl+K: instant search over the local library, plus actions and navigation. */
export function CommandPalette() {
  const open = useUiStore((s) => s.commandOpen)
  const setOpen = useUiStore((s) => s.setCommandOpen)
  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Buscar" hideTitle position="top" size="md">
      <PaletteBody onClose={() => setOpen(false)} />
    </Modal>
  )
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const games = useGames()
  const navigate = useNavigate()
  const openAddGame = useUiStore((s) => s.openAddGame)
  const canEdit = useCanEdit()
  const listId = useId()
  const listRef = useRef<HTMLUListElement>(null)

  const items = useMemo<CommandItem[]>(() => {
    const go = (to: string) => () => {
      navigate(to)
      onClose()
    }
    const q = normalizeText(query)
    const gameItems: CommandItem[] = games
      .filter((g) => matchesQuery(g, query))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, MAX_GAMES)
      .map((g) => ({
        id: `game-${g.id}`,
        group: 'Jogos',
        label: g.title,
        hint: g.developers[0],
        icon: (
          <span className="relative">
            <Cover src={g.coverUrl} title={g.title} width={420} decorative className="aspect-[16/9] w-12 rounded-md" />
            <StatusDot status={g.status} className="absolute -right-0.5 -bottom-0.5 size-2 ring-2 ring-ink-900" />
          </span>
        ),
        run: go(`/jogo/${g.id}`),
      }))
    const actions: CommandItem[] = !canEdit ? [] : [
      {
        id: 'add',
        group: 'Ações',
        label: query.trim() ? `Adicionar “${query.trim()}”` : 'Adicionar jogo',
        hint: 'N',
        icon: <Plus className="size-4" />,
        run: () => openAddGame(),
      },
    ]
    const pages: CommandItem[] = [...NAV_ITEMS, { to: '/ajustes', label: 'Ajustes', hotkey: '' }]
      .filter((p) => !q || normalizeText(p.label).includes(q))
      .map((p) => ({
        id: `page-${p.to}`,
        group: 'Páginas',
        label: p.label,
        hint: p.hotkey || undefined,
        icon: <ArrowRight className="size-4" />,
        run: go(p.to),
      }))
    return [...gameItems, ...actions, ...pages]
  }, [canEdit, games, navigate, onClose, openAddGame, query])

  useEffect(() => setActiveIndex(0), [query])
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const delta = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((i) => (i + delta + items.length) % items.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      items[activeIndex]?.run()
    }
  }

  let lastGroup = ''

  return (
    <div>
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 pr-14">
        <Search className="size-[18px] shrink-0 text-ink-500" aria-hidden />
        <input
          data-autofocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Buscar na biblioteca…"
          aria-label="Buscar"
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={items[activeIndex] ? `${listId}-${items[activeIndex].id}` : undefined}
          className="h-16 flex-1 bg-transparent font-serif text-xl text-ink-100 placeholder:text-ink-600 focus:outline-none"
        />
      </div>

      <ul ref={listRef} id={listId} role="listbox" aria-label="Resultados" className="max-h-[58vh] overflow-y-auto p-2">
        {items.map((item, index) => {
          const header = item.group !== lastGroup ? item.group : null
          lastGroup = item.group
          return (
            <li key={item.id} role="presentation">
              {header && <p className="eyebrow px-3 pt-3 pb-2 text-[10px]">{header}</p>}
              <div
                id={`${listId}-${item.id}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseMove={() => setActiveIndex(index)}
                onClick={item.run}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-300 transition-colors duration-100',
                  index === activeIndex && 'bg-white/[0.05] text-ink-100',
                )}
              >
                <span className="flex min-w-8 items-center justify-center text-ink-400">{item.icon}</span>
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.hint && <span className="truncate text-xs text-ink-500">{item.hint}</span>}
                {index === activeIndex && <CornerDownLeft className="size-3.5 text-ink-500" aria-hidden />}
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex items-center gap-4 border-t border-white/[0.06] px-5 py-3 text-[11px] text-ink-500">
        <span className="flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd> navegar</span>
        <span className="flex items-center gap-1.5"><Kbd>Enter</Kbd> abrir</span>
        <span className="flex items-center gap-1.5"><Kbd>Esc</Kbd> fechar</span>
      </div>
    </div>
  )
}

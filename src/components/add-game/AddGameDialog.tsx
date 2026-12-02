import { KeyRound, Plus, Search } from 'lucide-react'
import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { Modal, Spinner } from '@/components/ui'
import { useAddGame } from '@/hooks/useAddGame'
import { useGameSearch } from '@/hooks/useGameSearch'
import { cn } from '@/lib/cn'
import { useCanEdit } from '@/store/useEditorStore'
import { useUiStore, type AddGameDefaults } from '@/store/useUiStore'
import { SearchResultItem } from './SearchResultItem'

/** "+" flow: type a name, pick a result, done. Metadata is fetched automatically. */
export function AddGameDialog() {
  const { open, defaults } = useUiStore((s) => s.addGame)
  const close = useUiStore((s) => s.closeAddGame)
  const canEdit = useCanEdit()
  return (
    <Modal open={open && canEdit} onClose={close} title="Adicionar jogo" hideTitle position="top" size="md">
      <AddGameSearch defaults={defaults} onDone={close} />
    </Modal>
  )
}

function AddGameSearch({ defaults, onDone }: { defaults: AddGameDefaults; onDone: () => void }) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const search = useGameSearch(query)
  const { addFromSearch, addManual, loadingId } = useAddGame(defaults)
  const listId = useId()

  const canAddManual = query.trim().length > 0
  const optionCount = search.results.length + (canAddManual ? 1 : 0)

  useEffect(() => setActiveIndex(0), [search.results])

  const choose = async (index: number) => {
    const result = search.results[index]
    if (result) {
      if (await addFromSearch(result)) onDone()
    } else if (canAddManual) {
      addManual(query)
      onDone()
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!optionCount) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const delta = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((i) => (i + delta + optionCount) % optionCount)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      void choose(activeIndex)
    }
  }

  const optionId = (i: number) => `${listId}-opt-${i}`

  return (
    <div>
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 pr-14">
        <Search className="size-[18px] shrink-0 text-ink-500" aria-hidden />
        <input
          data-autofocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Buscar jogo… ex.: The Last of Us"
          aria-label="Nome do jogo"
          role="combobox"
          aria-expanded={optionCount > 0}
          aria-controls={listId}
          aria-activedescendant={optionCount ? optionId(activeIndex) : undefined}
          className="h-16 flex-1 bg-transparent font-serif text-xl text-ink-100 placeholder:text-ink-600 focus:outline-none"
        />
        {(search.status === 'loading' || search.pending) && query.trim().length > 1 && <Spinner />}
      </div>

      {!search.configured && (
        <div className="flex items-start gap-3 border-b border-white/[0.06] bg-forest-950/40 px-5 py-4 text-sm text-ink-300">
          <KeyRound className="mt-0.5 size-4 shrink-0 text-forest-300" aria-hidden />
          <p>
            A busca automática usa a API gratuita da RAWG.{' '}
            <Link to="/ajustes" onClick={onDone} className="text-ink-100 underline underline-offset-4">
              Configure sua chave em Ajustes
            </Link>
            . Enquanto isso, dá para adicionar pelo nome.
          </p>
        </div>
      )}

      <ul id={listId} role="listbox" aria-label="Resultados" className="max-h-[56vh] overflow-y-auto p-2">
        {search.status === 'error' && <li className="px-3 py-6 text-center text-sm text-danger">{search.error}</li>}
        {search.status === 'success' && !search.results.length && (
          <li className="px-3 py-6 text-center text-sm text-ink-500">Nada encontrado.</li>
        )}
        {search.results.map((result, index) => (
          <SearchResultItem
            key={result.sourceId}
            id={optionId(index)}
            result={result}
            active={index === activeIndex}
            loading={loadingId === result.sourceId}
            onHover={() => setActiveIndex(index)}
            onSelect={() => void choose(index)}
          />
        ))}
        {canAddManual && (
          <li
            id={optionId(search.results.length)}
            role="option"
            aria-selected={activeIndex === search.results.length}
            onMouseEnter={() => setActiveIndex(search.results.length)}
            onClick={() => void choose(search.results.length)}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-sm text-ink-400 transition-colors',
              activeIndex === search.results.length && 'bg-white/[0.05] text-ink-100',
            )}
          >
            <span className="flex size-8 items-center justify-center rounded-lg border border-dashed border-white/15">
              <Plus className="size-4" aria-hidden />
            </span>
            Adicionar “{query.trim()}” manualmente
          </li>
        )}
      </ul>
    </div>
  )
}

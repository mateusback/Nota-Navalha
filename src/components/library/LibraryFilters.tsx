import { Search, X } from 'lucide-react'
import { Button, Input, Segmented, Select } from '@/components/ui'
import { STATUSES } from '@/data/statuses'
import type { FilterOptions, LibraryFilters as Filters, LibraryView, SortKey } from '@/lib/filters'
import type { GameStatus } from '@/types'

const VIEWS: { value: LibraryView; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'favorites', label: 'Favoritos' },
  { value: 'playing', label: 'Jogando' },
  { value: 'backlog', label: 'Backlog' },
  { value: 'wishlist', label: 'Wishlist' },
]

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'recent', label: 'Adicionados recentemente' },
  { value: 'title', label: 'Nome' },
  { value: 'release', label: 'Lançamento' },
  { value: 'grade', label: 'Nota' },
  { value: 'hours', label: 'Horas jogadas' },
]

interface LibraryFiltersProps {
  filters: Filters
  options: FilterOptions
  active: boolean
  onChange: <K extends keyof Filters>(key: K, value: Filters[K]) => void
  onReset: () => void
}

export function LibraryFilters({ filters, options, active, onChange, onReset }: LibraryFiltersProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented label="Coleção" value={filters.view} options={VIEWS} onChange={(v) => onChange('view', v)} className="self-start" />
        <div className="relative lg:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
          <Input
            type="search"
            aria-label="Pesquisar na biblioteca"
            placeholder="Pesquisar título, estúdio, tag…"
            value={filters.query}
            onChange={(e) => onChange('query', e.target.value)}
            className="rounded-full pl-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto]">
        <Select aria-label="Plataforma" value={filters.platform} onChange={(e) => onChange('platform', e.target.value)}>
          <option value="">Todas as plataformas</option>
          {options.platforms.map((p) => <option key={p} value={p}>{p}</option>)}
        </Select>
        <Select aria-label="Gênero" value={filters.genre} onChange={(e) => onChange('genre', e.target.value)}>
          <option value="">Todos os gêneros</option>
          {options.genres.map((g) => <option key={g} value={g}>{g}</option>)}
        </Select>
        <Select aria-label="Ano de lançamento" value={filters.year} onChange={(e) => onChange('year', e.target.value)}>
          <option value="">Todos os anos</option>
          {options.years.map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
        <Select aria-label="Status" value={filters.status} onChange={(e) => onChange('status', e.target.value as GameStatus | '')}>
          <option value="">Todos os status</option>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </Select>
        <Select aria-label="Ordenar por" value={filters.sort} onChange={(e) => onChange('sort', e.target.value as SortKey)}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
        {active && (
          <Button variant="ghost" icon={<X />} onClick={onReset} className="col-span-full justify-self-start lg:col-span-1">
            Limpar
          </Button>
        )}
      </div>
    </div>
  )
}

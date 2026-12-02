import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { DEFAULT_FILTERS, type LibraryFilters } from '@/lib/filters'

const KEYS = Object.keys(DEFAULT_FILTERS) as (keyof LibraryFilters)[]

/** Library filters live in the URL, so a filtered view can be bookmarked or shared. */
export function useLibraryFilters() {
  const [params, setParams] = useSearchParams()

  const filters = useMemo(() => {
    const out = { ...DEFAULT_FILTERS } as Record<keyof LibraryFilters, string>
    for (const key of KEYS) {
      const value = params.get(key)
      if (value !== null) out[key] = value
    }
    return out as LibraryFilters
  }, [params])

  const setFilter = useCallback(
    <K extends keyof LibraryFilters>(key: K, value: LibraryFilters[K]) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (value === DEFAULT_FILTERS[key] || value === '') next.delete(key)
          else next.set(key, String(value))
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const reset = useCallback(() => setParams({}, { replace: true }), [setParams])
  const active = KEYS.some((k) => k !== 'sort' && k !== 'view' && filters[k] !== DEFAULT_FILTERS[k])

  return { filters, setFilter, reset, active }
}

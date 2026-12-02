import { useEffect, useState } from 'react'
import type { GameSearchResult } from '@/services/games'
import { useDebouncedValue } from './useDebouncedValue'
import { useGameProvider } from './useGameProvider'

type SearchState =
  | { status: 'idle'; results: [] }
  | { status: 'loading'; results: GameSearchResult[] }
  | { status: 'success'; results: GameSearchResult[] }
  | { status: 'error'; results: []; error: string }

const MIN_LENGTH = 2

/** Debounced, cancellable remote search. */
export function useGameSearch(query: string) {
  const provider = useGameProvider()
  const debounced = useDebouncedValue(query.trim(), 350)
  const [state, setState] = useState<SearchState>({ status: 'idle', results: [] })

  useEffect(() => {
    if (!provider || debounced.length < MIN_LENGTH) {
      setState({ status: 'idle', results: [] })
      return
    }
    const controller = new AbortController()
    setState((s) => ({ status: 'loading', results: s.results }))
    provider
      .search(debounced, controller.signal)
      .then((results) => setState({ status: 'success', results }))
      .catch((error: Error) => {
        if (error.name !== 'AbortError') setState({ status: 'error', results: [], error: error.message })
      })
    return () => controller.abort()
  }, [provider, debounced])

  return { ...state, configured: provider !== null, pending: query.trim() !== debounced }
}

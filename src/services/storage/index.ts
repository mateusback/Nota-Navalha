import { createLocalStorageAdapter } from './localStorageAdapter'
import type { KeyValueStorage } from './types'

export type { KeyValueStorage } from './types'
export { StorageQuotaError } from './types'

/**
 * The single place that decides where data lives.
 * To move to Supabase, implement `KeyValueStorage` (e.g. a `journal` table with
 * `key text primary key, value jsonb`) and return it here.
 */
export const storage: KeyValueStorage = createLocalStorageAdapter()

export const STORAGE_KEYS = {
  journal: 'journal',
  settings: 'settings',
} as const

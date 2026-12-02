/**
 * Minimal key/value contract the stores persist through. It matches Zustand's
 * `StateStorage`, so any backend (localStorage, IndexedDB, Supabase…) that
 * implements these three methods can be swapped in `services/storage/index.ts`
 * without touching a single component or store.
 */
export interface KeyValueStorage {
  getItem(key: string): string | null | Promise<string | null>
  setItem(key: string, value: string): void | Promise<void>
  removeItem(key: string): void | Promise<void>
}

export class StorageQuotaError extends Error {
  constructor() {
    super('O armazenamento local está cheio. Exporte um backup e remova jogos antigos.')
    this.name = 'StorageQuotaError'
  }
}

import { createLocalRepository } from './localRepository'
import { createSupabaseRepository } from './supabaseRepository'
import type { JournalRepository } from './types'

export type { JournalChangeHandlers, JournalData, JournalRepository } from './types'
export { RepositoryError } from './types'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
/** `npm run dev` (mode "sandbox") never touches the public data, even with a .env. */
const sandbox = import.meta.env.MODE === 'sandbox'

/**
 * The single place that decides where data lives: public Supabase when it is
 * configured at build time, the browser's localStorage otherwise (and always
 * in the local sandbox).
 */
export const repository: JournalRepository =
  url && anonKey && !sandbox ? createSupabaseRepository(url, anonKey) : createLocalRepository()

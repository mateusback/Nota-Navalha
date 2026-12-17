import { createLocalStorageAdapter } from './localStorageAdapter'
import type { KeyValueStorage } from './types'

export type { KeyValueStorage } from './types'
export { StorageQuotaError } from './types'

/**
 * Browser-local key/value storage, for per-device data (settings, edit
 * password, voter id) and for the local journal repository. Shared data lives
 * behind `services/repository`.
 */
export const storage: KeyValueStorage = createLocalStorageAdapter()

export const STORAGE_KEYS = {
  settings: 'settings',
  editor: 'editor',
  voter: 'voter',
  /** Last host picked as a review's author on this device. */
  reviewer: 'reviewer',
} as const

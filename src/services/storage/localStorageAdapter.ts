import { StorageQuotaError, type KeyValueStorage } from './types'

const PREFIX = 'falha:'

/** Browser localStorage, namespaced and defensive (private mode, quota). */
export function createLocalStorageAdapter(prefix = PREFIX): KeyValueStorage {
  const available = (() => {
    try {
      const probe = `${prefix}__probe`
      window.localStorage.setItem(probe, '1')
      window.localStorage.removeItem(probe)
      return true
    } catch {
      return false
    }
  })()
  const memory = new Map<string, string>()

  return {
    getItem(key) {
      return available ? window.localStorage.getItem(prefix + key) : (memory.get(key) ?? null)
    },
    setItem(key, value) {
      if (!available) {
        memory.set(key, value)
        return
      }
      try {
        window.localStorage.setItem(prefix + key, value)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'QuotaExceededError') {
          throw new StorageQuotaError()
        }
        throw error
      }
    },
    removeItem(key) {
      if (available) window.localStorage.removeItem(prefix + key)
      else memory.delete(key)
    },
  }
}

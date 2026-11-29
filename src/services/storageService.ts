import type { AppData } from '@/types'
import { SCHEMA_VERSION } from '@/data/demoData'

/**
 * Where the app data is kept. The rest of the app only knows this interface,
 * so LocalStorage can later be replaced by a REST API / PostgreSQL implementation
 * without touching the store or the components.
 */
export interface DataRepository {
  /** Returns saved data, or null if nothing valid is saved. */
  load(): AppData | null
  save(data: AppData): void
  clear(): void
}

export const STORAGE_KEY = 'kotova-workforce:data'

/** Minimal shape check so that corrupted or outdated data never crashes the app. */
function isValidAppData(value: unknown): value is AppData {
  if (typeof value !== 'object' || value === null) return false
  const data = value as Partial<AppData>
  return (
    data.schemaVersion === SCHEMA_VERSION &&
    Array.isArray(data.employees) &&
    Array.isArray(data.locations) &&
    Array.isArray(data.shifts) &&
    Array.isArray(data.incidents) &&
    Array.isArray(data.activityLog) &&
    typeof data.settings === 'object' &&
    data.settings !== null
  )
}

/** LocalStorage implementation. `storage` is injectable for tests. */
export function createLocalStorageRepository(
  storage: Storage = window.localStorage,
  key: string = STORAGE_KEY,
): DataRepository {
  return {
    load() {
      try {
        const raw = storage.getItem(key)
        if (raw === null) return null
        const parsed: unknown = JSON.parse(raw)
        return isValidAppData(parsed) ? parsed : null
      } catch {
        // Invalid JSON or storage not accessible (e.g. privacy mode) -> start from demo data.
        return null
      }
    },
    save(data) {
      try {
        storage.setItem(key, JSON.stringify(data))
      } catch (error) {
        // Quota exceeded or storage disabled: the app keeps working, changes just won't survive a refresh.
        console.warn('Kotova Workforce: could not save data to LocalStorage.', error)
      }
    },
    clear() {
      storage.removeItem(key)
    },
  }
}

/** In-memory implementation, used in tests. */
export function createMemoryRepository(initial: AppData | null = null): DataRepository & { saved: AppData | null } {
  const repo = {
    saved: initial,
    load: () => (repo.saved ? structuredClone(repo.saved) : null),
    save: (data: AppData) => {
      repo.saved = structuredClone(data)
    },
    clear: () => {
      repo.saved = null
    },
  }
  return repo
}

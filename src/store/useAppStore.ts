import { create } from 'zustand'
import { createDemoData } from '@/data/demoData'
import { createActivityEntry, prependActivity, type ActivityInput } from '@/services/activityService'
import { createLocalStorageRepository, type DataRepository } from '@/services/storageService'
import type { AppData } from '@/types'

/**
 * Global application state.
 *
 * The store is the only place that changes data. Components call actions,
 * actions use the (pure) services for business rules, then update state.
 * Every change is saved through the DataRepository automatically (see subscribe below).
 */
export interface AppState extends AppData {
  /** Adds an Activity Log entry. Used by other actions; exposed for flows that only need logging. */
  logActivity: (input: ActivityInput) => void
  /** Restores the original demo data set (relative to the current date). */
  resetDemoData: () => void
}

/** Only the data part of the state (without functions) is persisted. */
export function selectData(state: AppState): AppData {
  return {
    schemaVersion: state.schemaVersion,
    employees: state.employees,
    locations: state.locations,
    shifts: state.shifts,
    incidents: state.incidents,
    activityLog: state.activityLog,
    settings: state.settings,
  }
}

/**
 * Factory so tests can create an isolated store with an in-memory repository and a fixed clock.
 * The app uses the single `useAppStore` instance created below.
 */
export function createAppStore(repository: DataRepository, clock: () => Date = () => new Date()) {
  const initialData = repository.load() ?? createDemoData(clock())

  const store = create<AppState>()((set) => ({
    ...initialData,

    logActivity: (input) =>
      set((state) => ({ activityLog: prependActivity(state.activityLog, createActivityEntry(input, clock())) })),

    resetDemoData: () => {
      const fresh = createDemoData(clock())
      const entry = createActivityEntry(
        { action: 'Demo Data Reset', description: 'Demo data restored to the original data set.' },
        clock(),
      )
      set({ ...fresh, activityLog: prependActivity(fresh.activityLog, entry) })
    },
  }))

  // Persist after every change. Saving the first state too means a fresh demo survives a refresh.
  repository.save(selectData(store.getState()))
  store.subscribe((state) => repository.save(selectData(state)))

  return store
}

export const useAppStore = createAppStore(createLocalStorageRepository())

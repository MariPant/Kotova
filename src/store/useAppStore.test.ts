import { createDemoData } from '@/data/demoData'
import { createLocalStorageRepository, createMemoryRepository } from '@/services/storageService'
import { createAppStore, selectData } from './useAppStore'

const NOW = new Date(2026, 10, 29, 9, 0)
const clock = () => NOW

describe('app store', () => {
  it('starts with demo data when nothing is saved, and saves it immediately', () => {
    const repo = createMemoryRepository()
    const store = createAppStore(repo, clock)
    expect(selectData(store.getState())).toEqual(createDemoData(NOW))
    expect(repo.saved).toEqual(createDemoData(NOW))
  })

  it('starts with saved data when it exists', () => {
    const saved = createDemoData(NOW)
    saved.employees = saved.employees.slice(0, 3)
    const store = createAppStore(createMemoryRepository(saved), clock)
    expect(store.getState().employees).toHaveLength(3)
  })

  it('logs activity newest first and persists it', () => {
    const repo = createMemoryRepository()
    const store = createAppStore(repo, clock)
    store.getState().logActivity({ action: 'Shift Created', description: 'Test entry', locationId: 'loc-01' })

    const [first] = store.getState().activityLog
    expect(first).toMatchObject({
      action: 'Shift Created',
      description: 'Test entry',
      locationId: 'loc-01',
      employeeId: null,
      timestamp: NOW.toISOString(),
    })
    expect(repo.saved?.activityLog[0]?.description).toBe('Test entry')
  })

  it('reset restores the original demo data and records the reset', () => {
    const store = createAppStore(createMemoryRepository(), clock)
    store.setState({ employees: [], shifts: [] })

    store.getState().resetDemoData()

    const state = store.getState()
    expect(state.employees).toHaveLength(12)
    expect(state.shifts).toEqual(createDemoData(NOW).shifts)
    expect(state.activityLog[0]?.action).toBe('Demo Data Reset')
  })

  it('keeps changes across a "browser refresh" (new store, same LocalStorage)', () => {
    const first = createAppStore(createLocalStorageRepository(localStorage), clock)
    first.getState().logActivity({ action: 'Settings Updated', description: 'Before refresh' })

    const afterRefresh = createAppStore(createLocalStorageRepository(localStorage), clock)
    expect(afterRefresh.getState().activityLog[0]?.description).toBe('Before refresh')
  })
})

import { createDemoData } from '@/data/demoData'
import { STORAGE_KEY, createLocalStorageRepository } from './storageService'

const NOW = new Date(2026, 10, 29, 9, 0)

describe('LocalStorage repository', () => {
  it('returns null when nothing is saved', () => {
    expect(createLocalStorageRepository(localStorage).load()).toBeNull()
  })

  it('saves and loads the same data', () => {
    const repo = createLocalStorageRepository(localStorage)
    const data = createDemoData(NOW)
    repo.save(data)
    expect(repo.load()).toEqual(data)
  })

  it('ignores corrupted JSON instead of crashing', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(createLocalStorageRepository(localStorage).load()).toBeNull()
  })

  it('ignores data saved with an older schema version', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...createDemoData(NOW), schemaVersion: 0 }))
    expect(createLocalStorageRepository(localStorage).load()).toBeNull()
  })

  it('ignores data with a missing collection', () => {
    const { shifts: _shifts, ...withoutShifts } = createDemoData(NOW)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withoutShifts))
    expect(createLocalStorageRepository(localStorage).load()).toBeNull()
  })

  it('clears saved data', () => {
    const repo = createLocalStorageRepository(localStorage)
    repo.save(createDemoData(NOW))
    repo.clear()
    expect(repo.load()).toBeNull()
  })
})

import type { ActivityLogEntry } from '@/types'
import {
  createActivityEntry,
  DEFAULT_ACTIVITY_FILTERS,
  filterActivity,
  groupActivityByDay,
  MAX_LOG_ENTRIES,
  prependActivity,
} from './activityService'

const at = (day: number, hour: number) => new Date(2026, 10, day, hour, 0)

// Newest first, like the real log.
const log: ActivityLogEntry[] = [
  createActivityEntry(
    {
      action: 'Employee Replaced',
      description: 'Anna replaced by Johanna',
      employeeId: 'emp-07',
      locationId: 'loc-01',
    },
    at(30, 9),
  ),
  createActivityEntry({ action: 'Incident Created', description: 'Water leak', locationId: 'loc-05' }, at(30, 8)),
  createActivityEntry({ action: 'Settings Updated', description: 'Cost per km 0.53' }, at(28, 15)),
]

const filter = (patch: Partial<typeof DEFAULT_ACTIVITY_FILTERS>) =>
  filterActivity(log, { ...DEFAULT_ACTIVITY_FILTERS, ...patch }).map((e) => e.action)

describe('activity log', () => {
  it('adds new entries on top and keeps at most MAX_LOG_ENTRIES', () => {
    let entries: ActivityLogEntry[] = []
    for (let i = 0; i < MAX_LOG_ENTRIES + 5; i++)
      entries = prependActivity(entries, createActivityEntry({ action: 'Shift Created', description: `#${i}` }))
    expect(entries).toHaveLength(MAX_LOG_ENTRIES)
    expect(entries[0]?.description).toBe(`#${MAX_LOG_ENTRIES + 4}`)
  })

  it('filters by action, employee, location, text and date range', () => {
    expect(filter({})).toHaveLength(3)
    expect(filter({ action: 'Incident Created' })).toEqual(['Incident Created'])
    expect(filter({ employeeId: 'emp-07' })).toEqual(['Employee Replaced'])
    expect(filter({ locationId: 'loc-05' })).toEqual(['Incident Created'])
    expect(filter({ search: 'JOHANNA' })).toEqual(['Employee Replaced'])
    expect(filter({ from: '2026-11-29' })).toEqual(['Employee Replaced', 'Incident Created'])
    expect(filter({ to: '2026-11-28' })).toEqual(['Settings Updated'])
  })

  it('groups entries by day, newest day first', () => {
    const groups = groupActivityByDay(log)
    expect(groups.map((g) => [g.day, g.entries.length])).toEqual([
      ['2026-11-30', 2],
      ['2026-11-28', 1],
    ])
  })
})

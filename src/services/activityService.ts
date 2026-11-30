import type { ActivityAction, ActivityLogEntry } from '@/types'
import { createId } from '@/utils/idUtils'
import { toDateKey } from '@/utils/dateUtils'

/** Keep the log bounded so LocalStorage does not grow forever. */
export const MAX_LOG_ENTRIES = 500

export interface ActivityInput {
  action: ActivityAction
  description: string
  employeeId?: string | null
  locationId?: string | null
}

export function createActivityEntry(input: ActivityInput, now: Date = new Date()): ActivityLogEntry {
  return {
    id: createId('log'),
    timestamp: now.toISOString(),
    action: input.action,
    description: input.description,
    employeeId: input.employeeId ?? null,
    locationId: input.locationId ?? null,
  }
}

/** Adds an entry to the top of the log (newest first) and trims old entries. */
export function prependActivity(log: ActivityLogEntry[], entry: ActivityLogEntry): ActivityLogEntry[] {
  return [entry, ...log].slice(0, MAX_LOG_ENTRIES)
}

// ---------- Activity Log page ----------

export interface ActivityFilters {
  search: string
  action: ActivityAction | 'all'
  employeeId: string // 'all' or an id
  locationId: string // 'all' or an id
  /** Inclusive date range as yyyy-MM-dd; '' = no limit. Compared with the local date of the entry. */
  from: string
  to: string
}

export const DEFAULT_ACTIVITY_FILTERS: ActivityFilters = {
  search: '',
  action: 'all',
  employeeId: 'all',
  locationId: 'all',
  from: '',
  to: '',
}

export function filterActivity(log: ActivityLogEntry[], filters: ActivityFilters): ActivityLogEntry[] {
  const query = filters.search.trim().toLowerCase()
  return log.filter((entry) => {
    const day = toDateKey(new Date(entry.timestamp))
    return (
      (!query || entry.description.toLowerCase().includes(query)) &&
      (filters.action === 'all' || entry.action === filters.action) &&
      (filters.employeeId === 'all' || entry.employeeId === filters.employeeId) &&
      (filters.locationId === 'all' || entry.locationId === filters.locationId) &&
      (!filters.from || day >= filters.from) &&
      (!filters.to || day <= filters.to)
    )
  })
}

/** Groups (already sorted, newest first) entries by local day for the timeline. */
export function groupActivityByDay(log: ActivityLogEntry[]): { day: string; entries: ActivityLogEntry[] }[] {
  const groups: { day: string; entries: ActivityLogEntry[] }[] = []
  for (const entry of log) {
    const day = toDateKey(new Date(entry.timestamp))
    const last = groups[groups.length - 1]
    if (last?.day === day) last.entries.push(entry)
    else groups.push({ day, entries: [entry] })
  }
  return groups
}

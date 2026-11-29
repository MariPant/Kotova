import type { ActivityAction, ActivityLogEntry } from '@/types'
import { createId } from '@/utils/idUtils'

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

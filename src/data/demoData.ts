import { subDays, subHours, subMinutes } from 'date-fns'
import type { ActivityLogEntry, AppData } from '@/types'
import { addDaysToKey, formatDate } from '@/utils/dateUtils'
import { createDemoContext, type DemoContext } from './demoContext'
import { DEFAULT_SETTINGS } from './defaultSettings'
import { createDemoEmployees } from './employees'
import { createDemoIncidents } from './incidents'
import { DEMO_LOCATIONS } from './locations'
import { createDemoShifts } from './shifts'

/** Increase when the shape of AppData changes, so old LocalStorage data is ignored. */
export const SCHEMA_VERSION = 1

function createDemoActivityLog(ctx: DemoContext): ActivityLogEntry[] {
  const { now, scenarioDate: D } = ctx
  // Newest first, like the Activity Log page shows it.
  return [
    {
      id: 'log-05',
      timestamp: subMinutes(now, 39).toISOString(),
      action: 'Incident Created',
      description: 'Incident "Anna Korhonen reported sick" created with priority Critical.',
      employeeId: 'emp-01',
      locationId: 'loc-01',
    },
    {
      id: 'log-04',
      timestamp: subMinutes(now, 40).toISOString(),
      action: 'Employee Marked Sick',
      description: `Anna Korhonen marked as Sick Leave until ${formatDate(addDaysToKey(D, 1))}. 1 shift needs a replacement.`,
      employeeId: 'emp-01',
      locationId: 'loc-01',
    },
    {
      id: 'log-03',
      timestamp: subHours(now, 2).toISOString(),
      action: 'Incident Created',
      description: 'Incident "Water leak clean-up at Tikkurila Office" created with priority High.',
      employeeId: null,
      locationId: 'loc-05',
    },
    {
      id: 'log-02',
      timestamp: subDays(now, 1).toISOString(),
      action: 'Shift Created',
      description: `Unassigned shift created at Clinic Windows on ${formatDate(addDaysToKey(D, 4))} 12:00–15:00.`,
      employeeId: null,
      locationId: 'loc-07',
    },
    {
      id: 'log-01',
      timestamp: subDays(now, 3).toISOString(),
      action: 'Employee Assigned',
      description: `Johanna Koskinen assigned to Kallio Studio Apartment on ${formatDate(D)} 05:00–06:30.`,
      employeeId: 'emp-07',
      locationId: 'loc-04',
    },
  ]
}

/**
 * Builds the complete fictional demo data set relative to `now`.
 * Pure function: the same `now` always gives the same data (important for tests and "Reset Demo Data").
 */
export function createDemoData(now: Date = new Date()): AppData {
  const ctx = createDemoContext(now)
  return {
    schemaVersion: SCHEMA_VERSION,
    employees: createDemoEmployees(ctx),
    // Copy so that edits in the app never change the constant.
    locations: DEMO_LOCATIONS.map((location) => structuredClone(location)),
    shifts: createDemoShifts(ctx),
    incidents: createDemoIncidents(ctx),
    activityLog: createDemoActivityLog(ctx),
    settings: structuredClone(DEFAULT_SETTINGS),
  }
}

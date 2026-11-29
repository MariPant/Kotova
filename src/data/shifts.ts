import type { DateKey, Location, Priority, Shift, ShiftStatus, TimeOfDay } from '@/types'
import { addDaysToKey, combineDateTime } from '@/utils/dateUtils'
import type { DemoContext } from './demoContext'
import { DEMO_LOCATIONS } from './locations'

/** Status of an assigned shift based on the current time: past -> Completed, now -> In Progress. */
function statusByTime(date: DateKey, start: TimeOfDay, end: TimeOfDay, now: Date): ShiftStatus {
  if (combineDateTime(date, end) <= now) return 'Completed'
  if (combineDateTime(date, start) <= now) return 'In Progress'
  return 'Confirmed'
}

interface ShiftSeed {
  id: string
  locationId: string
  employeeId: string | null
  date: DateKey
  startTime: TimeOfDay
  endTime: TimeOfDay
  /** Overrides the location priority. */
  priority?: Priority
  /** Overrides the status computed from time. */
  status?: ShiftStatus
  notes?: string
}

function toShift(seed: ShiftSeed, now: Date): Shift {
  const location = DEMO_LOCATIONS.find((l) => l.id === seed.locationId) as Location
  const status =
    seed.status ?? (seed.employeeId === null ? 'Open' : statusByTime(seed.date, seed.startTime, seed.endTime, now))
  return {
    id: seed.id,
    locationId: seed.locationId,
    employeeId: seed.employeeId,
    date: seed.date,
    startTime: seed.startTime,
    endTime: seed.endTime,
    priority: seed.priority ?? location.priority,
    status,
    requiredSkills: [...location.requiredSkills],
    requiredCertifications: [...location.requiredCertifications],
    notes: seed.notes,
  }
}

/**
 * 24 shifts: customer history (completed), today's work, the scenario week and unassigned shifts.
 * D = scenario Monday (see demoContext.ts).
 */
export function createDemoShifts(ctx: DemoContext): Shift[] {
  const T = ctx.today
  const D = ctx.scenarioDate
  const day = (offset: number) => addDaysToKey(D, offset)

  const seeds: ShiftSeed[] = [
    // --- Customer history (always in the past). Used for "customer continuity". ---
    { id: 'sh-01', locationId: 'loc-01', employeeId: 'emp-01', date: day(-10), startTime: '07:00', endTime: '12:00' },
    { id: 'sh-02', locationId: 'loc-01', employeeId: 'emp-01', date: day(-17), startTime: '07:00', endTime: '12:00' },
    // Sanna covered Pasila once when Anna was away -> she is a "Previous Cleaner" there.
    { id: 'sh-03', locationId: 'loc-01', employeeId: 'emp-05', date: day(-24), startTime: '07:00', endTime: '12:00' },
    { id: 'sh-04', locationId: 'loc-02', employeeId: 'emp-07', date: day(-11), startTime: '09:00', endTime: '12:00' },

    // --- Today ---
    { id: 'sh-05', locationId: 'loc-03', employeeId: 'emp-06', date: T, startTime: '10:00', endTime: '14:00' },
    { id: 'sh-06', locationId: 'loc-07', employeeId: 'emp-08', date: T, startTime: '12:00', endTime: '15:00' },
    { id: 'sh-07', locationId: 'loc-06', employeeId: 'emp-10', date: T, startTime: '13:00', endTime: '15:00' },
    {
      id: 'sh-08',
      locationId: 'loc-08',
      employeeId: null,
      date: T,
      startTime: '14:00',
      endTime: '17:00',
      priority: 'High',
    },

    // --- Scenario Monday ---
    // MAIN SCENARIO: Anna (regular cleaner) is sick -> needs replacement.
    {
      id: 'sh-09',
      locationId: 'loc-01',
      employeeId: 'emp-01',
      date: D,
      startTime: '07:00',
      endTime: '12:00',
      status: 'Needs Replacement',
      notes: 'Regular weekly office cleaning incl. floor scrubbing.',
    },
    // Johanna finishes in Kallio at 06:30, ~2 km from Pasila.
    { id: 'sh-10', locationId: 'loc-04', employeeId: 'emp-07', date: D, startTime: '05:00', endTime: '06:30' },
    // Mikko is busy at the same time -> overlap.
    { id: 'sh-11', locationId: 'loc-05', employeeId: 'emp-02', date: D, startTime: '08:00', endTime: '11:00' },
    // Timo must be in Järvenpää at 12:15 -> cannot make it from Pasila at 12:00.
    { id: 'sh-12', locationId: 'loc-07', employeeId: 'emp-08', date: D, startTime: '12:15', endTime: '14:30' },
    { id: 'sh-13', locationId: 'loc-03', employeeId: 'emp-06', date: D, startTime: '14:00', endTime: '17:00' },
    { id: 'sh-14', locationId: 'loc-08', employeeId: 'emp-04', date: D, startTime: '15:00', endTime: '18:00' },

    // --- Rest of the scenario week ---
    { id: 'sh-15', locationId: 'loc-02', employeeId: 'emp-09', date: day(1), startTime: '09:00', endTime: '12:00' },
    // Petri: long afternoon at Tikkurila -> 9 h this week ("higher workload" in the scenario).
    {
      id: 'sh-16',
      locationId: 'loc-05',
      employeeId: 'emp-06',
      date: day(1),
      startTime: '12:00',
      endTime: '18:00',
      notes: 'Extended clean after office renovation.',
    },
    { id: 'sh-17', locationId: 'loc-06', employeeId: 'emp-03', date: day(1), startTime: '10:00', endTime: '12:00' },
    { id: 'sh-18', locationId: 'loc-03', employeeId: 'emp-09', date: day(2), startTime: '10:00', endTime: '14:00' },
    { id: 'sh-19', locationId: 'loc-02', employeeId: 'emp-07', date: day(2), startTime: '09:00', endTime: '12:00' },
    { id: 'sh-20', locationId: 'loc-05', employeeId: 'emp-02', date: day(2), startTime: '08:00', endTime: '11:00' },
    { id: 'sh-21', locationId: 'loc-05', employeeId: 'emp-05', date: day(3), startTime: '08:00', endTime: '11:00' },
    { id: 'sh-22', locationId: 'loc-08', employeeId: 'emp-04', date: day(3), startTime: '09:00', endTime: '12:00' },

    // --- Unassigned ---
    { id: 'sh-23', locationId: 'loc-03', employeeId: null, date: day(3), startTime: '10:00', endTime: '14:00' },
    { id: 'sh-24', locationId: 'loc-07', employeeId: null, date: day(4), startTime: '12:00', endTime: '15:00' },
  ]

  return seeds.map((seed) => toShift(seed, ctx.now))
}

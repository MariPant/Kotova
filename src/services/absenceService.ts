import type { Absence, Employee, Incident, Location, Shift } from '@/types'
import { combineDateTime, formatDate } from '@/utils/dateUtils'
import { createId } from '@/utils/idUtils'
import { createAbsenceIncident } from './incidentService'

export interface AbsenceInput {
  type: Absence['type']
  from: string
  to: string
  note?: string
}

export interface AbsenceResult {
  employee: Employee
  /** All shifts, with the affected ones changed to "Needs Replacement". */
  shifts: Shift[]
  affectedShifts: Shift[]
  newIncidents: Incident[]
}

export function validateAbsence(input: AbsenceInput): string[] {
  if (!input.from || !input.to) return ['Please choose both dates.']
  if (input.to < input.from) return ['The end date must be on or after the start date.']
  return []
}

/**
 * Registers an absence (sick leave, vacation, unavailable):
 * 1. adds it to the employee,
 * 2. marks their upcoming shifts in that period as "Needs Replacement",
 * 3. creates one "Employee Absence" incident per affected shift (so a replacement can be started from it).
 * Shifts are NOT reassigned automatically — the manager decides (Smart Replacement).
 */
export function applyAbsence(
  employee: Employee,
  input: AbsenceInput,
  shifts: Shift[],
  locations: Location[],
  now: Date,
): AbsenceResult {
  const absence: Absence = { id: createId('abs'), ...input }
  const updatedEmployee: Employee = { ...employee, absences: [...employee.absences, absence] }

  const isAffected = (s: Shift) =>
    s.employeeId === employee.id &&
    s.date >= input.from &&
    s.date <= input.to &&
    (s.status === 'Confirmed' || s.status === 'Open') &&
    combineDateTime(s.date, s.startTime) > now

  const affectedShifts: Shift[] = []
  const updatedShifts = shifts.map((s) => {
    if (!isAffected(s)) return s
    const changed: Shift = { ...s, status: 'Needs Replacement' }
    affectedShifts.push(changed)
    return changed
  })

  const newIncidents = affectedShifts.map((s) =>
    createAbsenceIncident(
      employee,
      s,
      locations.find((l) => l.id === s.locationId),
      input.type,
      now,
    ),
  )

  return { employee: updatedEmployee, shifts: updatedShifts, affectedShifts, newIncidents }
}

export function describeAbsence(input: AbsenceInput): string {
  return `${input.type} ${formatDate(input.from)}–${formatDate(input.to)}`
}

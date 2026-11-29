import { subHours } from 'date-fns'
import type { Employee, Incident, Location, Priority, Shift } from '@/types'
import { combineDateTime, formatDate } from '@/utils/dateUtils'
import { createId } from '@/utils/idUtils'

export const DEFAULT_MANAGER = 'Heidi Aalto'

/** "Pasila Office Center, 30.11.2026 07:00–12:00" */
export function describeShift(shift: Pick<Shift, 'date' | 'startTime' | 'endTime'>, location?: Location): string {
  return `${location?.name ?? 'Unknown location'}, ${formatDate(shift.date)} ${shift.startTime}–${shift.endTime}`
}

/** Absence of a cleaner on an important shift is more urgent. */
function absencePriority(shift: Shift): Priority {
  return shift.priority === 'High' || shift.priority === 'Critical' ? 'Critical' : 'High'
}

/** Incident for a shift that lost its cleaner. Deadline: 1 hour before the shift starts. */
export function createAbsenceIncident(
  employee: Employee,
  shift: Shift,
  location: Location | undefined,
  absenceType: string,
  now: Date,
): Incident {
  const shiftStart = combineDateTime(shift.date, shift.startTime)
  return {
    id: createId('inc'),
    type: 'Employee Absence',
    title: `${employee.fullName} — ${absenceType}`,
    description: `${employee.fullName} is not available (${absenceType}). Shift ${describeShift(shift, location)} needs a replacement.`,
    employeeId: employee.id,
    locationId: shift.locationId,
    shiftId: shift.id,
    priority: absencePriority(shift),
    createdAt: now.toISOString(),
    deadline: subHours(shiftStart, 1).toISOString(),
    assignedManager: DEFAULT_MANAGER,
    status: 'Open',
  }
}

export function isActiveIncident(incident: Incident): boolean {
  return incident.status === 'Open' || incident.status === 'In Progress'
}

export function isOverdue(incident: Incident, now: Date): boolean {
  return isActiveIncident(incident) && new Date(incident.deadline) < now
}

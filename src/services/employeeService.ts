import { endOfISOWeek, startOfISOWeek } from 'date-fns'
import type { Absence, DateKey, Employee, EmployeeStatus, Shift } from '@/types'
import { combineDateTime, durationHours, fromDateKey, toDateKey } from '@/utils/dateUtils'

/** The absence covering a date, if any. */
export function findAbsenceOn(employee: Employee, date: DateKey): Absence | undefined {
  return employee.absences.find((absence) => absence.from <= date && date <= absence.to)
}

/** Shifts that count as work for the employee ("Needs Replacement" shifts are being given away). */
function countsAsWork(shift: Shift): boolean {
  return shift.status !== 'Needs Replacement'
}

/**
 * Current status, derived (never stored):
 * absence today -> its type; a shift running right now -> Working; otherwise Available.
 */
export function getEmployeeStatus(employee: Employee, shifts: Shift[], now: Date): EmployeeStatus {
  if (!employee.active) return 'Unavailable'
  const absence = findAbsenceOn(employee, toDateKey(now))
  if (absence) return absence.type

  const working = shifts.some(
    (s) =>
      s.employeeId === employee.id &&
      countsAsWork(s) &&
      s.status !== 'Completed' &&
      combineDateTime(s.date, s.startTime) <= now &&
      now < combineDateTime(s.date, s.endTime),
  )
  return working ? 'Working' : 'Available'
}

/** Monday–Sunday range (ISO week) that contains the date. */
export function getWeekRange(date: DateKey): { start: DateKey; end: DateKey } {
  const day = fromDateKey(date)
  return { start: toDateKey(startOfISOWeek(day)), end: toDateKey(endOfISOWeek(day)) }
}

/** Hours of a shift. */
export function shiftHours(shift: Pick<Shift, 'startTime' | 'endTime'>): number {
  return durationHours(shift.startTime, shift.endTime)
}

/** Scheduled hours of an employee in the ISO week containing `date`. `excludeShiftId` = the shift being edited. */
export function getWeeklyHours(employeeId: string, shifts: Shift[], date: DateKey, excludeShiftId?: string): number {
  const { start, end } = getWeekRange(date)
  return shifts
    .filter(
      (s) =>
        s.employeeId === employeeId &&
        s.id !== excludeShiftId &&
        countsAsWork(s) &&
        s.date >= start &&
        s.date <= end,
    )
    .reduce((sum, s) => sum + shiftHours(s), 0)
}

/** Sort shifts chronologically. */
export function byDateTime(a: Shift, b: Shift): number {
  return a.date === b.date ? a.startTime.localeCompare(b.startTime) : a.date.localeCompare(b.date)
}

/** Completed shifts of the employee, newest first. */
export function getPreviousAssignments(employeeId: string, shifts: Shift[]): Shift[] {
  return shifts.filter((s) => s.employeeId === employeeId && s.status === 'Completed').sort((a, b) => byDateTime(b, a))
}

/** Upcoming (not completed) shifts of the employee, soonest first. */
export function getUpcomingAssignments(employeeId: string, shifts: Shift[], now: Date): Shift[] {
  return shifts
    .filter(
      (s) => s.employeeId === employeeId && s.status !== 'Completed' && combineDateTime(s.date, s.endTime) > now,
    )
    .sort(byDateTime)
}

/** Number of completed visits of the employee at a location (customer familiarity). */
export function countVisitsAtLocation(employeeId: string, locationId: string, shifts: Shift[]): number {
  return shifts.filter((s) => s.employeeId === employeeId && s.locationId === locationId && s.status === 'Completed')
    .length
}

/** "Anna Korhonen" -> "AK" */
export function getInitials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

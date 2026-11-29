import { addDays, isWeekend } from 'date-fns'
import type { AppData, Employee, EmployeeStatus, Incident, Shift } from '@/types'
import { EMPLOYEE_STATUSES } from '@/types'
import { combineDateTime, toDateKey } from '@/utils/dateUtils'
import { byDateTime, getEmployeeStatus, getWeekRange, getWeeklyHours } from './employeeService'
import { estimateTravel, getTravelOrigin, type TravelEstimate } from './geographicService'
import { isActiveIncident, isOverdue } from './incidentService'

/** Dashboard figures. All derived from the current data, so they update with every change. */

export interface DashboardStats {
  totalEmployees: number
  availableEmployees: number
  todaysShifts: number
  unassignedShifts: number
  activeIncidents: number
  completedTasks: number
}

const isUpcoming = (s: Shift, now: Date) => combineDateTime(s.date, s.endTime) > now

export function getDashboardStats(data: AppData, now: Date): DashboardStats {
  const today = toDateKey(now)
  const active = data.employees.filter((e) => e.active)
  return {
    totalEmployees: active.length,
    // Available = not absent today (includes employees currently working a shift).
    availableEmployees: active.filter((e) => {
      const status = getEmployeeStatus(e, data.shifts, now)
      return status === 'Available' || status === 'Working'
    }).length,
    todaysShifts: data.shifts.filter((s) => s.date === today).length,
    unassignedShifts: data.shifts.filter(
      (s) => (s.employeeId === null || s.status === 'Needs Replacement') && isUpcoming(s, now),
    ).length,
    activeIncidents: data.incidents.filter(isActiveIncident).length,
    completedTasks: data.shifts.filter((s) => s.status === 'Completed').length,
  }
}

export function getTodaysShifts(shifts: Shift[], now: Date): Shift[] {
  const today = toDateKey(now)
  return shifts.filter((s) => s.date === today).sort(byDateTime)
}

/** Next shifts after today. */
export function getUpcomingShifts(shifts: Shift[], now: Date, limit = 6): Shift[] {
  const today = toDateKey(now)
  return shifts
    .filter((s) => s.date > today && s.status !== 'Completed')
    .sort(byDateTime)
    .slice(0, limit)
}

export function getAvailabilitySummary(
  employees: Employee[],
  shifts: Shift[],
  now: Date,
): Record<EmployeeStatus, Employee[]> {
  const summary = Object.fromEntries(EMPLOYEE_STATUSES.map((s) => [s, [] as Employee[]])) as Record<
    EmployeeStatus,
    Employee[]
  >
  for (const employee of employees.filter((e) => e.active))
    summary[getEmployeeStatus(employee, shifts, now)].push(employee)
  return summary
}

export type UrgentIssue =
  | { kind: 'replacement'; shift: Shift; sortKey: string }
  | { kind: 'unassigned'; shift: Shift; sortKey: string }
  | { kind: 'incident'; incident: Incident; overdue: boolean; sortKey: string }

const URGENT_HORIZON_DAYS = 7

/**
 * What a manager must act on: shifts that need a replacement, unassigned shifts in the next 7 days,
 * and active incidents that are overdue or High/Critical. Soonest first.
 */
export function getUrgentIssues(data: AppData, now: Date): UrgentIssue[] {
  const horizon = toDateKey(addDays(now, URGENT_HORIZON_DAYS))
  const issues: UrgentIssue[] = []

  for (const shift of data.shifts) {
    if (!isUpcoming(shift, now) || shift.date > horizon) continue
    const sortKey = `${shift.date} ${shift.startTime}`
    if (shift.status === 'Needs Replacement') issues.push({ kind: 'replacement', shift, sortKey })
    else if (shift.employeeId === null) issues.push({ kind: 'unassigned', shift, sortKey })
  }

  // Absence incidents are already represented by their "replacement" shift above.
  const representedShiftIds = new Set(issues.flatMap((i) => (i.kind === 'replacement' ? [i.shift.id] : [])))
  for (const incident of data.incidents.filter(isActiveIncident)) {
    if (incident.shiftId && representedShiftIds.has(incident.shiftId)) continue
    const overdue = isOverdue(incident, now)
    if (overdue || incident.priority === 'High' || incident.priority === 'Critical') {
      // Overdue incidents first (sort key "0..."), then by deadline.
      issues.push({
        kind: 'incident',
        incident,
        overdue,
        sortKey: overdue ? `0 ${incident.deadline}` : incident.deadline.replace('T', ' '),
      })
    }
  }

  return issues.sort((a, b) => a.sortKey.localeCompare(b.sortKey))
}

/** On weekends the manager is planning the coming week, so the dashboard defaults to it. */
export function getDefaultWorkloadWeek(now: Date): string {
  return toDateKey(isWeekend(now) ? addDays(now, 7) : now)
}

export interface WorkloadRow {
  employee: Employee
  hours: number
  maxHours: number
}

export function getWeeklyWorkload(data: AppData, weekDate: string): WorkloadRow[] {
  return data.employees
    .filter((e) => e.active)
    .map((employee) => ({
      employee,
      hours: getWeeklyHours(employee.id, data.shifts, weekDate),
      maxHours: employee.maxWeeklyHours,
    }))
    .sort((a, b) => b.hours - a.hours || a.employee.fullName.localeCompare(b.employee.fullName))
}

export interface ShiftTravel {
  shift: Shift
  employee: Employee
  fromLabel: string
  travel: TravelEstimate
}

export interface TravelOverview {
  shiftCount: number
  totalRoadKm: number
  totalCost: number
  averageCost: number
  mostExpensive: ShiftTravel[]
}

/** Estimated travel of all assigned shifts in a week (from home or the previous shift that day). */
export function getTravelOverview(data: AppData, weekDate: string, top = 3): TravelOverview {
  const { start, end } = getWeekRange(weekDate)
  const rows: ShiftTravel[] = []
  for (const shift of data.shifts) {
    if (shift.date < start || shift.date > end || !shift.employeeId || shift.status === 'Needs Replacement') continue
    const employee = data.employees.find((e) => e.id === shift.employeeId)
    const location = data.locations.find((l) => l.id === shift.locationId)
    if (!employee || !location) continue
    const origin = getTravelOrigin(employee, shift, data.shifts, data.locations)
    rows.push({
      shift,
      employee,
      fromLabel: origin.label,
      travel: estimateTravel(origin.coordinates, location.coordinates, data.settings),
    })
  }
  const totalRoadKm = rows.reduce((sum, r) => sum + r.travel.estimatedRoadKm, 0)
  const totalCost = rows.reduce((sum, r) => sum + r.travel.estimatedCost, 0)
  return {
    shiftCount: rows.length,
    totalRoadKm,
    totalCost,
    averageCost: rows.length ? totalCost / rows.length : 0,
    mostExpensive: [...rows].sort((a, b) => b.travel.estimatedCost - a.travel.estimatedCost).slice(0, top),
  }
}

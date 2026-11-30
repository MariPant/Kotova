import { subHours } from 'date-fns'
import type { Employee, Incident, IncidentStatus, IncidentType, Location, Priority, Shift } from '@/types'
import { combineDateTime, formatDate, formatDateTime } from '@/utils/dateUtils'
import { createId } from '@/utils/idUtils'
import type { ActivityInput } from './activityService'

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

// ---------- Tasks & Incidents page ----------

/** Fields a manager can edit. `id` and `createdAt` are set by the store. */
export type IncidentInput = Omit<Incident, 'id' | 'createdAt'>

const PRIORITY_RANK: Record<Priority, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 }

export const INCIDENT_SORT_MODES = ['Deadline', 'Priority', 'Newest'] as const
export type IncidentSortMode = (typeof INCIDENT_SORT_MODES)[number]

/**
 * Sorting. Active incidents always come before closed ones, so finished work never hides open work.
 * Ties fall back to the deadline (soonest first).
 */
export function sortIncidents(incidents: Incident[], mode: IncidentSortMode): Incident[] {
  const byDeadline = (a: Incident, b: Incident) => a.deadline.localeCompare(b.deadline)
  const compare: Record<IncidentSortMode, (a: Incident, b: Incident) => number> = {
    Deadline: byDeadline,
    Priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || byDeadline(a, b),
    Newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  }
  return [...incidents].sort(
    (a, b) => Number(!isActiveIncident(a)) - Number(!isActiveIncident(b)) || compare[mode](a, b),
  )
}

/** 'active' = Open + In Progress, 'closed' = Resolved + Cancelled, 'overdue' = active and past the deadline. */
export type IncidentStatusFilter = 'all' | 'active' | 'closed' | 'overdue' | IncidentStatus

export interface IncidentFilters {
  search: string
  status: IncidentStatusFilter
  priority: Priority | 'all'
  type: IncidentType | 'all'
  manager: string // 'all' or a manager name
}

export const DEFAULT_INCIDENT_FILTERS: IncidentFilters = {
  search: '',
  status: 'active',
  priority: 'all',
  type: 'all',
  manager: 'all',
}

function matchesStatus(incident: Incident, status: IncidentStatusFilter, now: Date): boolean {
  if (status === 'all') return true
  if (status === 'active') return isActiveIncident(incident)
  if (status === 'closed') return !isActiveIncident(incident)
  if (status === 'overdue') return isOverdue(incident, now)
  return incident.status === status
}

export function filterIncidents(incidents: Incident[], filters: IncidentFilters, now: Date): Incident[] {
  const query = filters.search.trim().toLowerCase()
  return incidents.filter(
    (i) =>
      (!query || `${i.title} ${i.description}`.toLowerCase().includes(query)) &&
      matchesStatus(i, filters.status, now) &&
      (filters.priority === 'all' || i.priority === filters.priority) &&
      (filters.type === 'all' || i.type === filters.type) &&
      (filters.manager === 'all' || i.assignedManager === filters.manager),
  )
}

export interface IncidentCounts {
  open: number
  inProgress: number
  overdue: number
  closed: number
}

export function countIncidents(incidents: Incident[], now: Date): IncidentCounts {
  return {
    open: incidents.filter((i) => i.status === 'Open').length,
    inProgress: incidents.filter((i) => i.status === 'In Progress').length,
    overdue: incidents.filter((i) => isOverdue(i, now)).length,
    closed: incidents.filter((i) => !isActiveIncident(i)).length,
  }
}

/**
 * The linked shift still has no cleaner -> the incident can open Smart Replacement.
 * Works for any incident type (absence, missed shift, schedule conflict).
 */
export function getReplacementShift(incident: Incident, shifts: Shift[]): Shift | undefined {
  if (!isActiveIncident(incident) || !incident.shiftId) return undefined
  const shift = shifts.find((s) => s.id === incident.shiftId)
  return shift && (shift.status === 'Needs Replacement' || shift.employeeId === null) ? shift : undefined
}

/**
 * Activity Log entries for an edit: one general "Incident Updated", plus dedicated entries
 * for the changes a manager cares about most (reassignment, resolution).
 */
export function describeIncidentChanges(previous: Incident, next: IncidentInput): ActivityInput[] {
  const links = { employeeId: next.employeeId, locationId: next.locationId }
  const changes: string[] = []
  if (previous.priority !== next.priority) changes.push(`priority ${previous.priority} → ${next.priority}`)
  if (previous.deadline !== next.deadline) changes.push(`deadline ${formatDateTime(next.deadline)}`)
  if (previous.status !== next.status && next.status !== 'Resolved')
    changes.push(`status ${previous.status} → ${next.status}`)
  const otherFieldsChanged = (['title', 'description', 'type', 'employeeId', 'locationId', 'shiftId'] as const).some(
    (key) => previous[key] !== next[key],
  )
  if (otherFieldsChanged) changes.push('details edited')

  const logs: ActivityInput[] = []
  if (changes.length > 0)
    logs.push({ action: 'Incident Updated', description: `Incident "${next.title}": ${changes.join(', ')}.`, ...links })
  if (previous.assignedManager !== next.assignedManager)
    logs.push({
      action: 'Task Reassigned',
      description: `Incident "${next.title}" reassigned from ${previous.assignedManager} to ${next.assignedManager}.`,
      ...links,
    })
  if (previous.status !== 'Resolved' && next.status === 'Resolved')
    logs.push({ action: 'Incident Resolved', description: `Incident "${next.title}" resolved.`, ...links })
  return logs
}

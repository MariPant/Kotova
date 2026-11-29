import type { AppSettings, Employee, Location, Shift, ShiftStatus } from '@/types'
import { formatDate, timeToMinutes, weekdayOf } from '@/utils/dateUtils'
import { findAbsenceOn, getWeeklyHours, shiftHours } from './employeeService'
import { estimateTravel } from './geographicService'

/**
 * Scheduling rules. Pure functions: data in, list of problems out.
 * The same rules are used by the shift form (live feedback), the store (blocks invalid saves)
 * and the Smart Replacement engine (hard eligibility requirements).
 */

export type ValidationCode =
  | 'INVALID_TIME'
  | 'UNKNOWN_LOCATION'
  | 'INACTIVE_EMPLOYEE'
  | 'ABSENT'
  | 'NOT_WORKING_DAY'
  | 'OUTSIDE_AVAILABILITY'
  | 'MISSING_SKILLS'
  | 'MISSING_CERTIFICATIONS'
  | 'OVERLAP'
  | 'TRAVEL_FROM_PREVIOUS'
  | 'TRAVEL_TO_NEXT'
  | 'MAX_WEEKLY_HOURS'

export interface ValidationIssue {
  code: ValidationCode
  message: string
}

/** The data the rules need. Passing it explicitly keeps the functions pure and testable. */
export interface SchedulingContext {
  employees: Employee[]
  locations: Location[]
  shifts: Shift[]
  settings: AppSettings
}

/** A shift being created (no id yet) or edited. */
export type ShiftDraft = Omit<Shift, 'id'> & { id?: string }

const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) =>
  timeToMinutes(aStart) < timeToMinutes(bEnd) && timeToMinutes(bStart) < timeToMinutes(aEnd)

/** Shifts of an employee on the same day that block time (ignores the shift itself and given-away shifts). */
function otherShiftsOfEmployeeOnDay(employeeId: string, draft: ShiftDraft, shifts: Shift[]): Shift[] {
  return shifts.filter(
    (s) =>
      s.employeeId === employeeId && s.id !== draft.id && s.date === draft.date && s.status !== 'Needs Replacement',
  )
}

export function validateShiftTimes(draft: Pick<Shift, 'startTime' | 'endTime'>): ValidationIssue[] {
  if (timeToMinutes(draft.endTime) <= timeToMinutes(draft.startTime)) {
    return [{ code: 'INVALID_TIME', message: 'End time must be after start time.' }]
  }
  return []
}

/**
 * All reasons why `employee` cannot work `draft`. Empty array = valid assignment.
 * Checks, in order: availability (absence, weekly schedule), skills, certifications,
 * overlapping shifts, travel time to/from neighbouring shifts, maximum weekly hours.
 */
export function validateAssignment(draft: ShiftDraft, employee: Employee, ctx: SchedulingContext): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const name = employee.fullName
  const location = ctx.locations.find((l) => l.id === draft.locationId)

  // 1. Availability
  if (!employee.active) {
    issues.push({ code: 'INACTIVE_EMPLOYEE', message: `${name} is not an active employee.` })
  }
  const absence = findAbsenceOn(employee, draft.date)
  if (absence) {
    issues.push({
      code: 'ABSENT',
      message: `${name} is absent: ${absence.type} ${formatDate(absence.from)}–${formatDate(absence.to)}.`,
    })
  }
  const window = employee.availability[weekdayOf(draft.date)]
  if (!window) {
    issues.push({ code: 'NOT_WORKING_DAY', message: `${name} does not work on ${formatDate(draft.date)} (day off).` })
  } else if (
    timeToMinutes(draft.startTime) < timeToMinutes(window.start) ||
    timeToMinutes(draft.endTime) > timeToMinutes(window.end)
  ) {
    issues.push({
      code: 'OUTSIDE_AVAILABILITY',
      message: `${name} is only available ${window.start}–${window.end} on that day, not for the entire shift.`,
    })
  }

  // 2. Skills and 3. certifications
  const missingSkills = draft.requiredSkills.filter((skill) => !employee.skills.includes(skill))
  if (missingSkills.length > 0) {
    issues.push({ code: 'MISSING_SKILLS', message: `Missing required skills: ${missingSkills.join(', ')}.` })
  }
  const missingCerts = draft.requiredCertifications.filter((c) => !employee.certifications.includes(c))
  if (missingCerts.length > 0) {
    issues.push({
      code: 'MISSING_CERTIFICATIONS',
      message: `Missing required certifications: ${missingCerts.join(', ')}.`,
    })
  }

  // 4. Schedule conflicts
  const sameDay = otherShiftsOfEmployeeOnDay(employee.id, draft, ctx.shifts)
  for (const other of sameDay) {
    if (overlaps(draft.startTime, draft.endTime, other.startTime, other.endTime)) {
      const otherLocation = ctx.locations.find((l) => l.id === other.locationId)
      issues.push({
        code: 'OVERLAP',
        message: `Overlaps with ${name}'s shift ${other.startTime}–${other.endTime} at ${otherLocation?.name ?? 'another location'}.`,
      })
    }
  }

  // 5. Travel time between consecutive shifts
  if (location) {
    const nonOverlapping = sameDay.filter((s) => !overlaps(draft.startTime, draft.endTime, s.startTime, s.endTime))
    const previous = nonOverlapping
      .filter((s) => timeToMinutes(s.endTime) <= timeToMinutes(draft.startTime))
      .sort((a, b) => timeToMinutes(b.endTime) - timeToMinutes(a.endTime))[0]
    const next = nonOverlapping
      .filter((s) => timeToMinutes(s.startTime) >= timeToMinutes(draft.endTime))
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))[0]

    const checkTravel = (from: Location, to: Location, gapMinutes: number, code: ValidationCode, label: string) => {
      const travel = estimateTravel(from.coordinates, to.coordinates, ctx.settings)
      const needed = travel.estimatedMinutes + ctx.settings.travelBufferMinutes
      if (needed > gapMinutes) {
        issues.push({
          code,
          message:
            `${label}: travel ${from.name} → ${to.name} takes about ${travel.estimatedMinutes} min ` +
            `(≈${travel.estimatedRoadKm.toFixed(1)} km estimated) + ${ctx.settings.travelBufferMinutes} min buffer, ` +
            `but there are only ${gapMinutes} min between the shifts.`,
        })
      }
    }

    const previousLocation = previous && ctx.locations.find((l) => l.id === previous.locationId)
    if (previous && previousLocation) {
      const gap = timeToMinutes(draft.startTime) - timeToMinutes(previous.endTime)
      checkTravel(
        previousLocation,
        location,
        gap,
        'TRAVEL_FROM_PREVIOUS',
        `Cannot arrive in time from the previous shift (ends ${previous.endTime})`,
      )
    }
    const nextLocation = next && ctx.locations.find((l) => l.id === next.locationId)
    if (next && nextLocation) {
      const gap = timeToMinutes(next.startTime) - timeToMinutes(draft.endTime)
      checkTravel(
        location,
        nextLocation,
        gap,
        'TRAVEL_TO_NEXT',
        `Cannot reach the next shift in time (starts ${next.startTime})`,
      )
    }
  }

  // 6. Maximum weekly working hours
  const alreadyScheduled = getWeeklyHours(employee.id, ctx.shifts, draft.date, draft.id)
  const total = alreadyScheduled + shiftHours(draft)
  if (total > employee.maxWeeklyHours) {
    issues.push({
      code: 'MAX_WEEKLY_HOURS',
      message: `Weekly limit exceeded: ${alreadyScheduled} h already scheduled + ${shiftHours(draft)} h = ${total} h (max ${employee.maxWeeklyHours} h).`,
    })
  }

  return issues
}

/**
 * Validates a whole shift before saving. Shifts marked "Needs Replacement" keep their absent
 * employee until a replacement is chosen, so their assignment is not re-validated.
 */
export function validateShift(draft: ShiftDraft, ctx: SchedulingContext): ValidationIssue[] {
  const issues = validateShiftTimes(draft)
  if (!ctx.locations.some((l) => l.id === draft.locationId)) {
    issues.push({ code: 'UNKNOWN_LOCATION', message: 'Please choose a location.' })
  }
  if (issues.length > 0 || draft.employeeId === null || draft.status === 'Needs Replacement') return issues

  const employee = ctx.employees.find((e) => e.id === draft.employeeId)
  if (!employee) return [{ code: 'INACTIVE_EMPLOYEE', message: 'The selected employee does not exist.' }]
  return validateAssignment(draft, employee, ctx)
}

/** Keeps status consistent with the assignment: no employee -> Open; newly assigned -> Confirmed. */
export function normalizeShiftStatus(draft: ShiftDraft, previous?: Shift): ShiftStatus {
  if (draft.employeeId === null) return 'Open'
  if (draft.status === 'Open') return 'Confirmed'
  if (draft.status === 'Needs Replacement' && previous && previous.employeeId !== draft.employeeId) return 'Confirmed'
  return draft.status
}

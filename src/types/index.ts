/**
 * Domain models for Kotova Workforce.
 *
 * Conventions:
 * - Dates are stored as "yyyy-MM-dd" strings (DateKey), times as "HH:mm" (24 h) strings.
 *   Plain strings are easy to persist as JSON and compare, and avoid time-zone surprises.
 * - Timestamps (createdAt, activity log) are ISO strings.
 * - Related objects are referenced by id (like foreign keys), never nested,
 *   so the same shape can later come from a REST API / PostgreSQL.
 * - Values that can be computed (employee status, weekly hours, customer history) are NOT stored;
 *   services derive them from shifts and absences so they can never get out of sync.
 */

// ---------- Reference values ----------

export const AREAS = [
  'Helsinki',
  'Espoo',
  'Vantaa',
  'Kauniainen',
  'Kerava',
  'Tuusula',
  'Järvenpää',
  'Nurmijärvi',
] as const
export type Area = (typeof AREAS)[number]

export const CLEANING_TYPES = [
  'Regular Home Cleaning',
  'Deep Cleaning',
  'Move-out Cleaning',
  'Window Cleaning',
  'Office Cleaning',
] as const
export type CleaningType = (typeof CLEANING_TYPES)[number]

/** Skills = the cleaning types plus extra specialist skills. */
export const SKILLS = [...CLEANING_TYPES, 'Floor Care', 'Carpet Care', 'Disinfection'] as const
export type Skill = (typeof SKILLS)[number]

export const CERTIFICATIONS = [
  'Occupational Safety Card', // Työturvallisuuskortti
  'Hygiene Passport', // Hygieniapassi
  'Cleaning Professional Qualification', // Puhtausalan ammattitutkinto
] as const
export type Certification = (typeof CERTIFICATIONS)[number]

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const
export type Priority = (typeof PRIORITIES)[number]

/** "yyyy-MM-dd" */
export type DateKey = string
/** "HH:mm", 24-hour clock */
export type TimeOfDay = string

export interface Coordinates {
  lat: number
  lng: number
}

// ---------- Employees ----------

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export type Weekday = (typeof WEEKDAYS)[number]

export interface TimeRange {
  start: TimeOfDay
  end: TimeOfDay
}

/** Regular weekly working window per weekday; null = does not work that day. */
export type WeeklyAvailability = Record<Weekday, TimeRange | null>

export const ABSENCE_TYPES = ['Sick Leave', 'On Vacation', 'Unavailable'] as const
export type AbsenceType = (typeof ABSENCE_TYPES)[number]

/** A dated absence. Inclusive date range. */
export interface Absence {
  id: string
  type: AbsenceType
  from: DateKey
  to: DateKey
  note?: string
}

/** Status shown in the UI. Derived from absences + shifts, never stored. */
export const EMPLOYEE_STATUSES = ['Available', 'Working', 'Sick Leave', 'Unavailable', 'On Vacation'] as const
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number]

export interface Employee {
  id: string
  fullName: string
  skills: Skill[]
  certifications: Certification[]
  availability: WeeklyAvailability
  absences: Absence[]
  maxWeeklyHours: number
  homeAddress: string
  homeArea: Area
  home: Coordinates
  preferredAreas: Area[]
  /** false = no longer employed / archived; kept for history. */
  active: boolean
}

// ---------- Customers & locations ----------

export interface Location {
  id: string
  customerName: string
  name: string
  address: string
  area: Area
  coordinates: Coordinates
  cleaningType: CleaningType
  requiredSkills: Skill[]
  requiredCertifications: Certification[]
  priority: Priority
  /** Default visit length in minutes. */
  cleaningDurationMinutes: number
  preferredStartTime: TimeOfDay
  specialInstructions: string
  /** Recurring customers have a familiar regular cleaner (Kotova's service principle). */
  recurring: boolean
  regularCleanerId: string | null
}

// ---------- Shifts ----------

export const SHIFT_STATUSES = ['Open', 'Confirmed', 'In Progress', 'Completed', 'Needs Replacement'] as const
export type ShiftStatus = (typeof SHIFT_STATUSES)[number]

export interface Shift {
  id: string
  locationId: string
  /** null = unassigned (status "Open"). */
  employeeId: string | null
  date: DateKey
  startTime: TimeOfDay
  endTime: TimeOfDay
  priority: Priority
  status: ShiftStatus
  /** Copied from the location when the shift is created; can be adjusted per shift. */
  requiredSkills: Skill[]
  requiredCertifications: Certification[]
  notes?: string
}

// ---------- Incidents ----------

export const INCIDENT_TYPES = [
  'Employee Absence',
  'Missed Shift',
  'Urgent Cleaning Request',
  'Schedule Conflict',
  'Employee Replacement',
  'Customer Request',
  'Location Issue',
] as const
export type IncidentType = (typeof INCIDENT_TYPES)[number]

export const INCIDENT_STATUSES = ['Open', 'In Progress', 'Resolved', 'Cancelled'] as const
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number]

export interface Incident {
  id: string
  type: IncidentType
  title: string
  description: string
  employeeId: string | null
  locationId: string | null
  shiftId: string | null
  priority: Priority
  /** ISO timestamp */
  createdAt: string
  /** ISO timestamp */
  deadline: string
  assignedManager: string
  status: IncidentStatus
}

// ---------- Activity log ----------

export const ACTIVITY_ACTIONS = [
  'Shift Created',
  'Shift Updated',
  'Shift Deleted',
  'Employee Assigned',
  'Employee Replaced',
  'Employee Marked Sick',
  'Employee Created',
  'Employee Updated',
  'Location Created',
  'Location Updated',
  'Location Deleted',
  'Incident Created',
  'Incident Updated',
  'Incident Resolved',
  'Task Reassigned',
  'Settings Updated',
  'Demo Data Reset',
] as const
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number]

export interface ActivityLogEntry {
  id: string
  /** ISO timestamp */
  timestamp: string
  action: ActivityAction
  description: string
  employeeId: string | null
  locationId: string | null
}

// ---------- Settings ----------

/** Weights of the Smart Replacement score, in percent. Should add up to 100. */
export interface ScoringWeights {
  geographicProximity: number
  customerContinuity: number
  workloadBalance: number
  skillMatch: number
  previousLocationProximity: number
  preferredWorkArea: number
}

export interface AppSettings {
  companyName: string
  currency: 'EUR'
  costPerKm: number
  /** Estimated road distance = straight-line distance × this multiplier. */
  roadDistanceMultiplier: number
  /** Used to estimate travel time from the estimated road distance. */
  averageSpeedKmh: number
  /** Minimum free time required between consecutive shifts on top of travel time. */
  travelBufferMinutes: number
  /** Default limit for new employees; each employee has their own maxWeeklyHours. */
  defaultMaxWeeklyHours: number
  /** Estimated distance at which the geographic score reaches 0. */
  maxMatchingDistanceKm: number
  scoringWeights: ScoringWeights
}

// ---------- Whole data set ----------

export interface AppData {
  /** Bumped when the stored shape changes; old saved data is then ignored. */
  schemaVersion: number
  employees: Employee[]
  locations: Location[]
  shifts: Shift[]
  incidents: Incident[]
  activityLog: ActivityLogEntry[]
  settings: AppSettings
}

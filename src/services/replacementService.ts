import type { AppData, CleaningType, Employee, Location, ScoringWeights, Shift, Skill } from '@/types'
import { formatDate, timeToMinutes, weekdayOf } from '@/utils/dateUtils'
import { formatCurrency, formatHours, formatKm, plural } from '@/utils/formatUtils'
import {
  continuityScore,
  geographicScore,
  skillMatchScore,
  weightedContributions,
  weightedTotal,
  workloadScore,
  type FamiliarityLevel,
} from '@/utils/scoringUtils'
import { countVisitsAtLocation, getWeeklyHours, shiftHours } from './employeeService'
import { estimateTravel, getTravelOrigin, type TravelEstimate, type TravelOrigin } from './geographicService'
import { validateAssignment, type ShiftDraft, type ValidationIssue } from './schedulingService'

/**
 * SMART REPLACEMENT ENGINE — independent of React, fully unit-tested.
 *
 * 1. Hard requirements: every employee is checked with the same rules as manual scheduling
 *    (availability, skills, certifications, overlaps, travel feasibility, weekly hours).
 *    Anyone failing a rule is a Rejected Candidate with the exact reasons.
 * 2. Scoring: eligible candidates get six component scores (0–100), combined with the weights
 *    from Settings (default 35/20/15/15/10/5).
 * 3. Kotova's continuity principle: if the customer's regular cleaner is eligible, they are
 *    recommended first. Continuity never overrides a hard requirement.
 * 4. The engine only recommends. Assigning is a separate step that the manager confirms.
 */

export type ScoreComponents = ScoringWeights

/** Skills that are useful on top of the required ones, per cleaning type ("relevant extra skills"). */
export const RELATED_SKILLS: Record<CleaningType, Skill[]> = {
  'Office Cleaning': ['Floor Care', 'Carpet Care', 'Window Cleaning', 'Disinfection'],
  'Regular Home Cleaning': ['Deep Cleaning', 'Window Cleaning', 'Carpet Care'],
  'Deep Cleaning': ['Floor Care', 'Carpet Care', 'Window Cleaning', 'Disinfection'],
  'Move-out Cleaning': ['Deep Cleaning', 'Floor Care', 'Window Cleaning'],
  'Window Cleaning': ['Deep Cleaning', 'Floor Care'],
}

export interface CandidateTravel {
  /** Where the trip to this shift starts: previous shift that day, or home. */
  origin: TravelOrigin
  /** The trip that would actually be driven (from `origin`). Used for cost. */
  trip: TravelEstimate
  fromHome: TravelEstimate
  /** Distance from the previous shift location that day, if any. */
  fromPrevious: TravelEstimate | null
  /** Distance to the next shift location that day, if any. */
  toNext: TravelEstimate | null
  /** Where the employee goes after this shift that day (for the map). */
  nextLocation: Location | null
}

export interface Candidate {
  employee: Employee
  totalScore: number
  scores: ScoreComponents
  contributions: ScoreComponents
  familiarity: FamiliarityLevel
  previousVisits: number
  travel: CandidateTravel
  weeklyHoursBefore: number
  weeklyHoursAfter: number
  extraSkills: Skill[]
  inPreferredArea: boolean
  isCurrentAssignee: boolean
  /** Human-readable "Why is this candidate recommended?" lines. */
  reasons: string[]
}

export interface RejectedCandidate {
  employee: Employee
  issues: ValidationIssue[]
}

export interface RegularCleanerCheck {
  employee: Employee
  available: boolean
  issues: ValidationIssue[]
}

export interface ReplacementResult {
  shift: Shift
  location: Location
  /** Sorted by "Best match" (regular cleaner first if eligible, then total score). */
  candidates: Candidate[]
  rejected: RejectedCandidate[]
  regularCleaner: RegularCleanerCheck | null
  recommended: Candidate | null
}

/** Same day, not the shift itself, not a shift that is being given away. */
function sameDayShifts(employeeId: string, shift: Shift, shifts: Shift[]): Shift[] {
  return shifts.filter(
    (s) =>
      s.employeeId === employeeId && s.id !== shift.id && s.date === shift.date && s.status !== 'Needs Replacement',
  )
}

function getFamiliarity(employee: Employee, location: Location, visits: number): FamiliarityLevel {
  if (location.regularCleanerId === employee.id) return 'Regular Cleaner'
  return visits > 0 ? 'Previous Cleaner' : 'New Replacement'
}

function buildCandidate(employee: Employee, shift: Shift, location: Location, data: AppData): Candidate {
  const { settings } = data
  const locationOf = (id: string) => data.locations.find((l) => l.id === id)

  // --- Geography ---
  const origin = getTravelOrigin(employee, shift, data.shifts, data.locations)
  const trip = estimateTravel(origin.coordinates, location.coordinates, settings)
  const fromHome = estimateTravel(employee.home, location.coordinates, settings)
  const dayShifts = sameDayShifts(employee.id, shift, data.shifts)
  const next = dayShifts
    .filter((s) => timeToMinutes(s.startTime) >= timeToMinutes(shift.endTime))
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))[0]
  const nextLocation = next && locationOf(next.locationId)
  const fromPrevious = origin.kind === 'previousShift' ? trip : null
  const toNext = nextLocation ? estimateTravel(location.coordinates, nextLocation.coordinates, settings) : null

  // Previous location proximity: rewards a cleaner who already works nearby that day
  // (closest of previous/next shift). No other shifts that day -> 0 (no route to build on).
  const routeKm = [fromPrevious, toNext].filter((t): t is TravelEstimate => t !== null).map((t) => t.estimatedRoadKm)
  const routeScore = routeKm.length > 0 ? geographicScore(Math.min(...routeKm), settings.maxMatchingDistanceKm) : 0

  // --- Continuity, workload, skills, area ---
  const previousVisits = countVisitsAtLocation(employee.id, location.id, data.shifts)
  const familiarity = getFamiliarity(employee, location, previousVisits)
  const weeklyHoursBefore = getWeeklyHours(employee.id, data.shifts, shift.date, shift.id)
  const pool = RELATED_SKILLS[location.cleaningType].filter((s) => !shift.requiredSkills.includes(s))
  const extraSkills = pool.filter((s) => employee.skills.includes(s))
  const inPreferredArea = employee.preferredAreas.includes(location.area)

  const scores: ScoreComponents = {
    geographicProximity: geographicScore(trip.estimatedRoadKm, settings.maxMatchingDistanceKm),
    customerContinuity: continuityScore(familiarity, previousVisits),
    workloadBalance: workloadScore(weeklyHoursBefore, employee.maxWeeklyHours),
    skillMatch: skillMatchScore(extraSkills.length, pool.length),
    previousLocationProximity: routeScore,
    preferredWorkArea: inPreferredArea ? 100 : 0,
  }

  const candidate: Candidate = {
    employee,
    totalScore: weightedTotal(scores, settings.scoringWeights),
    scores,
    contributions: weightedContributions(scores, settings.scoringWeights),
    familiarity,
    previousVisits,
    travel: { origin, trip, fromHome, fromPrevious, toNext, nextLocation: nextLocation ?? null },
    weeklyHoursBefore,
    weeklyHoursAfter: weeklyHoursBefore + shiftHours(shift),
    extraSkills,
    inPreferredArea,
    isCurrentAssignee: shift.employeeId === employee.id && shift.status !== 'Needs Replacement',
    reasons: [],
  }
  candidate.reasons = explainCandidate(candidate, shift, location, data)
  return candidate
}

/** "Why is this candidate recommended?" — every line comes from the same data used for scoring. */
export function explainCandidate(c: Candidate, shift: Shift, location: Location, data: AppData): string[] {
  const { settings } = data
  const window = c.employee.availability[weekdayOf(shift.date)]
  const lines: string[] = []

  lines.push(`Available for the entire shift${window ? ` (works ${window.start}–${window.end} that day)` : ''}.`)
  lines.push(
    shift.requiredSkills.length
      ? `All required skills matched: ${shift.requiredSkills.join(', ')}.`
      : 'No special skills required.',
  )
  if (c.extraSkills.length) lines.push(`Extra relevant skills: ${c.extraSkills.join(', ')}.`)
  if (shift.requiredCertifications.length)
    lines.push(`Has required certifications: ${shift.requiredCertifications.join(', ')}.`)
  lines.push('No schedule conflicts.')

  if (c.familiarity === 'Regular Cleaner')
    lines.push(`Regular cleaner of ${location.customerName} — the customer knows them.`)
  else if (c.familiarity === 'Previous Cleaner')
    lines.push(`Previously worked at this customer location (${plural(c.previousVisits, 'completed visit')}).`)
  else lines.push('No previous visits at this location — would be a new face for the customer.')

  const { origin, trip, fromHome } = c.travel
  if (origin.kind === 'previousShift') {
    lines.push(
      `Starts from the previous shift at ${origin.label}: ${formatKm(trip.estimatedRoadKm)} instead of ${formatKm(fromHome.estimatedRoadKm)} from home.`,
    )
  }
  lines.push(
    `Estimated travel distance: ${formatKm(trip.estimatedRoadKm)} (straight-line ${formatKm(trip.straightLineKm)}), about ${trip.estimatedMinutes} min.`,
  )
  lines.push(`Estimated travel cost: ${formatCurrency(trip.estimatedCost, settings.currency)}.`)
  if (c.travel.toNext)
    lines.push(`Next shift that day is ${formatKm(c.travel.toNext.estimatedRoadKm)} away — reachable in time.`)
  lines.push(
    `Weekly workload: ${formatHours(c.weeklyHoursBefore)} scheduled → ${formatHours(c.weeklyHoursAfter)} with this shift (max ${formatHours(c.employee.maxWeeklyHours)}).`,
  )
  lines.push(
    c.inPreferredArea
      ? `${location.area} is one of the employee’s preferred work areas.`
      : `${location.area} is not a preferred work area.`,
  )
  return lines
}

export const SORT_MODES = [
  'Best Match',
  'Lowest Travel Cost',
  'Shortest Distance',
  'Best Customer Continuity',
  'Lowest Workload',
] as const
export type SortMode = (typeof SORT_MODES)[number]

/** Stable comparators; ties fall back to total score, then name, so the order is always the same. */
export function sortCandidates(candidates: Candidate[], mode: SortMode): Candidate[] {
  const byScore = (a: Candidate, b: Candidate) =>
    b.totalScore - a.totalScore || a.employee.fullName.localeCompare(b.employee.fullName)
  const primary: Record<SortMode, (a: Candidate, b: Candidate) => number> = {
    // Kotova principle: an eligible regular cleaner always comes first.
    'Best Match': (a, b) => Number(b.familiarity === 'Regular Cleaner') - Number(a.familiarity === 'Regular Cleaner'),
    'Lowest Travel Cost': (a, b) => a.travel.trip.estimatedCost - b.travel.trip.estimatedCost,
    'Shortest Distance': (a, b) => a.travel.trip.estimatedRoadKm - b.travel.trip.estimatedRoadKm,
    'Best Customer Continuity': (a, b) => b.scores.customerContinuity - a.scores.customerContinuity,
    'Lowest Workload': (a, b) =>
      a.weeklyHoursBefore / a.employee.maxWeeklyHours - b.weeklyHoursBefore / b.employee.maxWeeklyHours,
  }
  return [...candidates].sort((a, b) => primary[mode](a, b) || byScore(a, b))
}

/** Evaluates every active employee for the shift. Returns null if the shift or its location does not exist. */
export function findReplacementCandidates(shiftId: string, data: AppData): ReplacementResult | null {
  const shift = data.shifts.find((s) => s.id === shiftId)
  const location = shift && data.locations.find((l) => l.id === shift.locationId)
  if (!shift || !location) return null

  const candidates: Candidate[] = []
  const rejected: RejectedCandidate[] = []

  for (const employee of data.employees.filter((e) => e.active)) {
    // Evaluate as if this employee were assigned to the shift.
    const draft: ShiftDraft = { ...shift, employeeId: employee.id, status: 'Confirmed' }
    const issues = validateAssignment(draft, employee, data)
    if (issues.length > 0) rejected.push({ employee, issues })
    else candidates.push(buildCandidate(employee, shift, location, data))
  }

  const regular = data.employees.find((e) => e.id === location.regularCleanerId)
  const regularRejection = regular && rejected.find((r) => r.employee.id === regular.id)
  const sorted = sortCandidates(candidates, 'Best Match')

  return {
    shift,
    location,
    candidates: sorted,
    rejected: rejected.sort((a, b) => a.employee.fullName.localeCompare(b.employee.fullName, 'fi')),
    regularCleaner: regular
      ? { employee: regular, available: !regularRejection, issues: regularRejection?.issues ?? [] }
      : null,
    recommended: sorted.find((c) => !c.isCurrentAssignee) ?? null,
  }
}

/** Short summary for the activity log. */
export function describeReplacement(c: Candidate, shift: Shift, location: Location, currency: string): string {
  return (
    `${c.employee.fullName} assigned to ${location.name}, ${formatDate(shift.date)} ${shift.startTime}–${shift.endTime} ` +
    `(score ${c.totalScore.toFixed(1)}, ${c.familiarity.toLowerCase()}, est. ${formatKm(c.travel.trip.estimatedRoadKm)} / ${formatCurrency(c.travel.trip.estimatedCost, currency)}).`
  )
}

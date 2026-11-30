import type { AppData, Coordinates, Location } from '@/types'
import { combineDateTime } from '@/utils/dateUtils'
import { getUrgentIssues } from './dashboardService'
import type { Candidate } from './replacementService'

/**
 * Data for the maps, prepared without React/Leaflet so it can be unit-tested.
 * The map components only draw what these functions return.
 */

export type MapPointKind = 'location' | 'home' | 'working'

export interface MapPoint {
  id: string
  kind: MapPointKind
  coordinates: Coordinates
  label: string
  detail: string
  /** Location that appears in the dashboard's Urgent Issues (same rule, one source of truth). */
  attention?: boolean
}

/** Locations, employee homes and where employees are working right now. */
export function getOperationsMapPoints(data: AppData, now: Date): MapPoint[] {
  const needsAttention = new Set(
    getUrgentIssues(data, now).map((issue) =>
      issue.kind === 'incident' ? issue.incident.locationId : issue.shift.locationId,
    ),
  )

  const locations: MapPoint[] = data.locations.map((l) => ({
    id: `location-${l.id}`,
    kind: 'location',
    coordinates: l.coordinates,
    label: l.name,
    detail: `${l.customerName} · ${l.area}`,
    attention: needsAttention.has(l.id),
  }))

  const active = data.employees.filter((e) => e.active)
  const homes: MapPoint[] = active.map((e) => ({
    id: `home-${e.id}`,
    kind: 'home',
    coordinates: e.home,
    label: e.fullName,
    detail: `Home area: ${e.homeArea}`,
  }))

  // A shift running right now (and not being given away) = the employee is at that location.
  const working: MapPoint[] = data.shifts.flatMap((s) => {
    const running =
      s.employeeId !== null &&
      s.status !== 'Needs Replacement' &&
      s.status !== 'Completed' &&
      combineDateTime(s.date, s.startTime) <= now &&
      now < combineDateTime(s.date, s.endTime)
    const employee = running ? active.find((e) => e.id === s.employeeId) : undefined
    const location = data.locations.find((l) => l.id === s.locationId)
    if (!employee || !location) return []
    return [
      {
        id: `working-${s.id}`,
        kind: 'working' as const,
        coordinates: location.coordinates,
        label: employee.fullName,
        detail: `Working now at ${location.name} until ${s.endTime}`,
      },
    ]
  })

  return [...locations, ...homes, ...working]
}

export interface JourneyLeg {
  from: Coordinates
  to: Coordinates
  fromLabel: string
  toLabel: string
  estimatedRoadKm: number
  estimatedMinutes: number
}

/**
 * The selected candidate's day around the shift: start point -> shift location -> next shift (if any).
 * Drawn as straight dashed lines: we only have straight-line estimates, not real road routes.
 */
export function getCandidateJourney(candidate: Candidate, location: Location): JourneyLeg[] {
  const { origin, trip, toNext, nextLocation } = candidate.travel
  const legs: JourneyLeg[] = [
    {
      from: origin.coordinates,
      to: location.coordinates,
      fromLabel: origin.label,
      toLabel: location.name,
      estimatedRoadKm: trip.estimatedRoadKm,
      estimatedMinutes: trip.estimatedMinutes,
    },
  ]
  if (toNext && nextLocation) {
    legs.push({
      from: location.coordinates,
      to: nextLocation.coordinates,
      fromLabel: location.name,
      toLabel: `${nextLocation.name} (next shift)`,
      estimatedRoadKm: toNext.estimatedRoadKm,
      estimatedMinutes: toNext.estimatedMinutes,
    })
  }
  return legs
}

/** South-west / north-east corners that contain all points (with a small margin). */
export function getBounds(points: Coordinates[], margin = 0.01): [[number, number], [number, number]] | null {
  if (points.length === 0) return null
  const lats = points.map((p) => p.lat)
  const lngs = points.map((p) => p.lng)
  return [
    [Math.min(...lats) - margin, Math.min(...lngs) - margin],
    [Math.max(...lats) + margin, Math.max(...lngs) + margin],
  ]
}

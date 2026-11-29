import type { AppSettings, Coordinates, Employee, Location, Shift } from '@/types'
import { haversineKm } from '@/utils/distanceUtils'
import { timeToMinutes } from '@/utils/dateUtils'

/**
 * Geographic estimates.
 *
 * MVP approximation (transparent, no paid routing service):
 *   estimated road distance = straight-line distance × roadDistanceMultiplier (default 1.25)
 *   estimated travel time   = estimated road distance / averageSpeedKmh
 *   estimated travel cost   = estimated road distance × costPerKm (default 0.53 EUR/km)
 *
 * These are ESTIMATES, not real road routes. To use a real routing provider later,
 * only this module needs to change.
 */
export interface TravelEstimate {
  straightLineKm: number
  estimatedRoadKm: number
  estimatedMinutes: number
  estimatedCost: number
}

type TravelSettings = Pick<AppSettings, 'roadDistanceMultiplier' | 'averageSpeedKmh' | 'costPerKm'>

export function estimateRoadKm(straightLineKm: number, roadDistanceMultiplier: number): number {
  return straightLineKm * roadDistanceMultiplier
}

/** Whole minutes, rounded up (being late is worse than being early). */
export function estimateTravelMinutes(roadKm: number, averageSpeedKmh: number): number {
  if (roadKm <= 0) return 0
  return Math.ceil((roadKm / averageSpeedKmh) * 60)
}

export function estimateTravelCost(roadKm: number, costPerKm: number): number {
  return roadKm * costPerKm
}

export function estimateTravel(from: Coordinates, to: Coordinates, settings: TravelSettings): TravelEstimate {
  const straightLineKm = haversineKm(from, to)
  const estimatedRoadKm = estimateRoadKm(straightLineKm, settings.roadDistanceMultiplier)
  return {
    straightLineKm,
    estimatedRoadKm,
    estimatedMinutes: estimateTravelMinutes(estimatedRoadKm, settings.averageSpeedKmh),
    estimatedCost: estimateTravelCost(estimatedRoadKm, settings.costPerKm),
  }
}

/** Where an employee travels from to reach a shift. */
export interface TravelOrigin {
  kind: 'home' | 'previousShift'
  label: string
  coordinates: Coordinates
  /** Set when kind = previousShift. */
  shift?: Shift
}

/**
 * The starting point for a shift: the location of the employee's previous shift that day
 * (if it ends before this shift starts), otherwise the employee's home.
 */
export function getTravelOrigin(
  employee: Employee,
  shift: Pick<Shift, 'id' | 'date' | 'startTime'>,
  shifts: Shift[],
  locations: Location[],
): TravelOrigin {
  const previous = shifts
    .filter(
      (s) =>
        s.employeeId === employee.id &&
        s.id !== shift.id &&
        s.date === shift.date &&
        s.status !== 'Needs Replacement' &&
        timeToMinutes(s.endTime) <= timeToMinutes(shift.startTime),
    )
    .sort((a, b) => timeToMinutes(b.endTime) - timeToMinutes(a.endTime))[0]

  const previousLocation = previous && locations.find((l) => l.id === previous.locationId)
  if (previous && previousLocation) {
    return {
      kind: 'previousShift',
      label: `${previousLocation.name} (shift ends ${previous.endTime})`,
      coordinates: previousLocation.coordinates,
      shift: previous,
    }
  }
  return { kind: 'home', label: `Home (${employee.homeArea})`, coordinates: employee.home }
}

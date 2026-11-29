import type { Location, Shift } from '@/types'
import { minutesToTime, timeToMinutes } from '@/utils/dateUtils'

const LAST_MINUTE_OF_DAY = 23 * 60 + 59

/** A location can only be deleted when it has no upcoming (not completed) shifts. */
export function getLocationDeleteBlockers(locationId: string, shifts: Shift[]): Shift[] {
  return shifts.filter((s) => s.locationId === locationId && s.status !== 'Completed')
}

/** Default values for a new shift at this location (preferred time + usual duration). */
export function shiftDefaultsFromLocation(location: Location) {
  const end = Math.min(
    timeToMinutes(location.preferredStartTime) + location.cleaningDurationMinutes,
    LAST_MINUTE_OF_DAY,
  )
  return {
    startTime: location.preferredStartTime,
    endTime: minutesToTime(end),
    priority: location.priority,
    requiredSkills: [...location.requiredSkills],
    requiredCertifications: [...location.requiredCertifications],
  }
}

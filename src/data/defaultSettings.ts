import type { AppSettings } from '@/types'

/** Default settings from the assignment brief. All of them are editable in Settings. */
export const DEFAULT_SETTINGS: AppSettings = {
  companyName: 'Kotova Demo',
  currency: 'EUR',
  costPerKm: 0.53,
  roadDistanceMultiplier: 1.25,
  averageSpeedKmh: 35, // average urban driving speed incl. traffic, used for travel time estimates
  travelBufferMinutes: 15,
  defaultMaxWeeklyHours: 37.5, // Finnish full-time working week
  maxMatchingDistanceKm: 40,
  scoringWeights: {
    geographicProximity: 35,
    customerContinuity: 20,
    workloadBalance: 15,
    skillMatch: 15,
    previousLocationProximity: 10,
    preferredWorkArea: 5,
  },
}

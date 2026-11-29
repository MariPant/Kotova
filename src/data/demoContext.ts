import { nextMondayAfter, toDateKey } from '@/utils/dateUtils'
import type { DateKey } from '@/types'

/**
 * Demo data is generated relative to "now", so the demo always looks current
 * (today's shifts are today, the absence scenario is in the coming week).
 *
 * scenarioDate = the next Monday. The main Smart Replacement scenario
 * (Anna Korhonen reports sick, 07:00–12:00) happens on that day.
 * Using a Monday keeps the whole scenario week (Mon–Sun) in the future, so weekly
 * working hours in the scenario are always the same regardless of today's weekday.
 */
export interface DemoContext {
  now: Date
  today: DateKey
  scenarioDate: DateKey
}

export function createDemoContext(now: Date): DemoContext {
  return {
    now,
    today: toDateKey(now),
    scenarioDate: toDateKey(nextMondayAfter(now)),
  }
}

/** Fictional managers responsible for incidents. */
export const MANAGERS = ['Heidi Aalto', 'Tuomas Kivelä'] as const

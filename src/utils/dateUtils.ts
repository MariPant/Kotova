import { addDays, format, nextMonday, parse, parseISO } from 'date-fns'
import type { DateKey, TimeOfDay, Weekday } from '@/types'
import { WEEKDAYS } from '@/types'

/** Finnish display formats used everywhere in the UI. */
export const DISPLAY_DATE = 'dd.MM.yyyy'
export const DISPLAY_TIME = 'HH:mm'

/** Date -> "yyyy-MM-dd" (the storage format). */
export function toDateKey(date: Date): DateKey {
  return format(date, 'yyyy-MM-dd')
}

/** "yyyy-MM-dd" -> Date at local midnight. */
export function fromDateKey(key: DateKey): Date {
  return parse(key, 'yyyy-MM-dd', new Date())
}

/** "2026-11-30" or Date -> "30.11.2026" */
export function formatDate(value: DateKey | Date): string {
  const date = typeof value === 'string' ? fromDateKey(value) : value
  return format(date, DISPLAY_DATE)
}

/** ISO timestamp -> "30.11.2026 07:00" */
export function formatDateTime(iso: string): string {
  return format(parseISO(iso), `${DISPLAY_DATE} ${DISPLAY_TIME}`)
}

/** "07:30" -> 450 (minutes since midnight). */
export function timeToMinutes(time: TimeOfDay): number {
  const [hours, minutes] = time.split(':').map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

/** 450 -> "07:30" */
export function minutesToTime(totalMinutes: number): TimeOfDay {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/** Date key + time -> local Date. */
export function combineDateTime(date: DateKey, time: TimeOfDay): Date {
  return parse(`${date} ${time}`, 'yyyy-MM-dd HH:mm', new Date())
}

/** Duration between two times on the same day, in hours (e.g. 07:00–12:00 -> 5). */
export function durationHours(start: TimeOfDay, end: TimeOfDay): number {
  return (timeToMinutes(end) - timeToMinutes(start)) / 60
}

/** Weekday key used in WeeklyAvailability ("mon" ... "sun"). */
export function weekdayOf(date: DateKey): Weekday {
  // date-fns getDay: 0 = Sunday ... 6 = Saturday; our list starts on Monday.
  const jsDay = fromDateKey(date).getDay()
  return WEEKDAYS[(jsDay + 6) % 7] as Weekday
}

/** The first Monday strictly after `today` (tomorrow if today is Sunday). */
export function nextMondayAfter(today: Date): Date {
  return nextMonday(today)
}

/** Shift a date key by n days. */
export function addDaysToKey(date: DateKey, days: number): DateKey {
  return toDateKey(addDays(fromDateKey(date), days))
}


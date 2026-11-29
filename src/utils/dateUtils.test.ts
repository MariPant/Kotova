import {
  addDaysToKey,
  combineDateTime,
  durationHours,
  formatDate,
  minutesToTime,
  nextMondayAfter,
  timeToMinutes,
  toDateKey,
  weekdayOf,
} from './dateUtils'

describe('dateUtils', () => {
  it('formats dates in Finnish format DD.MM.YYYY', () => {
    expect(formatDate('2026-11-30')).toBe('30.11.2026')
    expect(formatDate(new Date(2026, 0, 5))).toBe('05.01.2026')
  })

  it('converts between "HH:mm" and minutes', () => {
    expect(timeToMinutes('07:30')).toBe(450)
    expect(minutesToTime(450)).toBe('07:30')
    expect(minutesToTime(0)).toBe('00:00')
  })

  it('calculates duration in hours', () => {
    expect(durationHours('07:00', '12:00')).toBe(5)
    expect(durationHours('05:00', '06:30')).toBe(1.5)
  })

  it('returns weekday keys starting on Monday', () => {
    expect(weekdayOf('2026-11-30')).toBe('mon')
    expect(weekdayOf('2026-11-29')).toBe('sun')
  })

  it('finds the next Monday strictly after a date', () => {
    expect(toDateKey(nextMondayAfter(new Date(2026, 10, 29)))).toBe('2026-11-30') // Sunday -> tomorrow
    expect(toDateKey(nextMondayAfter(new Date(2026, 10, 30)))).toBe('2026-12-07') // Monday -> next week
  })

  it('adds days across month boundaries', () => {
    expect(addDaysToKey('2026-11-30', 2)).toBe('2026-12-02')
    expect(addDaysToKey('2026-12-01', -1)).toBe('2026-11-30')
  })

  it('combines a date key and a time into a local Date', () => {
    const date = combineDateTime('2026-11-30', '07:15')
    expect(date.getHours()).toBe(7)
    expect(date.getMinutes()).toBe(15)
    expect(date.getDate()).toBe(30)
  })
})

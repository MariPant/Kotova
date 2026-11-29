import type { AppData, Shift } from '@/types'
import { timeToMinutes, weekdayOf } from '@/utils/dateUtils'
import { createDemoData } from './demoData'

// Sunday 29.11.2026 09:00 -> scenario Monday is 30.11.2026 (the example date in the brief).
const SUNDAY = new Date(2026, 10, 29, 9, 0)
// A Wednesday, to check the data also works on other weekdays.
const WEDNESDAY = new Date(2026, 11, 2, 10, 0)

const isActiveIncident = (status: string) => status === 'Open' || status === 'In Progress'

describe.each([
  ['Sunday', SUNDAY],
  ['Wednesday', WEDNESDAY],
])('createDemoData (today = %s)', (_label, now) => {
  const data: AppData = createDemoData(now)
  const employeeIds = new Set(data.employees.map((e) => e.id))
  const locationIds = new Set(data.locations.map((l) => l.id))
  const shiftIds = new Set(data.shifts.map((s) => s.id))

  it('has the dataset size required by the brief', () => {
    expect(data.employees).toHaveLength(12)
    expect(data.locations).toHaveLength(8)
    expect(data.shifts.length).toBeGreaterThanOrEqual(20)
    expect(data.shifts.length).toBeLessThanOrEqual(25)
    const active = data.incidents.filter((i) => isActiveIncident(i.status))
    expect(active.length).toBeGreaterThanOrEqual(3)
    expect(active.length).toBeLessThanOrEqual(5)
    expect(data.shifts.filter((s) => s.status === 'Completed').length).toBeGreaterThanOrEqual(3)
    expect(data.shifts.filter((s) => s.employeeId === null).length).toBeGreaterThanOrEqual(2)
  })

  it('only references ids that exist', () => {
    for (const shift of data.shifts) {
      expect(locationIds.has(shift.locationId)).toBe(true)
      if (shift.employeeId) expect(employeeIds.has(shift.employeeId)).toBe(true)
    }
    for (const location of data.locations) {
      if (location.regularCleanerId) expect(employeeIds.has(location.regularCleanerId)).toBe(true)
    }
    for (const incident of data.incidents) {
      if (incident.employeeId) expect(employeeIds.has(incident.employeeId)).toBe(true)
      if (incident.locationId) expect(locationIds.has(incident.locationId)).toBe(true)
      if (incident.shiftId) expect(shiftIds.has(incident.shiftId)).toBe(true)
    }
  })

  it('places all coordinates in the Helsinki metropolitan / Kotova area', () => {
    const points = [...data.locations.map((l) => l.coordinates), ...data.employees.map((e) => e.home)]
    for (const { lat, lng } of points) {
      expect(lat).toBeGreaterThan(60.1)
      expect(lat).toBeLessThan(60.55)
      expect(lng).toBeGreaterThan(24.6)
      expect(lng).toBeLessThan(25.2)
    }
  })

  it('contains the main scenario: regular cleaner Anna is sick on the next Monday', () => {
    const shift = data.shifts.find((s) => s.id === 'sh-09') as Shift
    expect(weekdayOf(shift.date)).toBe('mon')
    expect(shift).toMatchObject({
      employeeId: 'emp-01',
      startTime: '07:00',
      endTime: '12:00',
      status: 'Needs Replacement',
    })
    expect(shift.requiredSkills).toEqual(['Office Cleaning', 'Floor Care'])
    expect(data.locations.find((l) => l.id === shift.locationId)?.regularCleanerId).toBe('emp-01')

    const anna = data.employees.find((e) => e.id === 'emp-01')
    const sick = anna?.absences.find((a) => a.type === 'Sick Leave')
    expect(sick && sick.from <= shift.date && shift.date <= sick.to).toBe(true)

    expect(data.incidents.find((i) => i.shiftId === 'sh-09')?.type).toBe('Employee Absence')
  })

  it('only contains valid assignments (skills, certifications, weekly availability, no overlaps)', () => {
    const assigned = data.shifts.filter((s) => s.employeeId && s.status !== 'Needs Replacement')
    for (const shift of assigned) {
      const employee = data.employees.find((e) => e.id === shift.employeeId)!
      const context = `${shift.id} / ${employee.fullName}`
      for (const skill of shift.requiredSkills) expect(employee.skills, context).toContain(skill)
      for (const cert of shift.requiredCertifications) expect(employee.certifications, context).toContain(cert)
      const window = employee.availability[weekdayOf(shift.date)]
      expect(window, context).not.toBeNull()
      expect(timeToMinutes(window!.start) <= timeToMinutes(shift.startTime), context).toBe(true)
      expect(timeToMinutes(shift.endTime) <= timeToMinutes(window!.end), context).toBe(true)

      const overlapping = assigned.filter(
        (other) =>
          other.id !== shift.id &&
          other.employeeId === shift.employeeId &&
          other.date === shift.date &&
          timeToMinutes(other.startTime) < timeToMinutes(shift.endTime) &&
          timeToMinutes(shift.startTime) < timeToMinutes(other.endTime),
      )
      expect(overlapping, context).toEqual([])
    }
  })

  it('has at least one overdue active incident', () => {
    expect(data.incidents.some((i) => isActiveIncident(i.status) && new Date(i.deadline) < now)).toBe(true)
  })
})

describe('createDemoData determinism', () => {
  it('returns the same data for the same time and independent copies', () => {
    const a = createDemoData(SUNDAY)
    const b = createDemoData(SUNDAY)
    expect(a).toEqual(b)
    a.locations[0]!.name = 'Changed'
    expect(b.locations[0]!.name).not.toBe('Changed')
    expect(createDemoData(SUNDAY).locations[0]!.name).toBe('Pasila Office Center')
  })

  it('uses the example date from the brief when today is 29.11.2026', () => {
    expect(createDemoData(SUNDAY).shifts.find((s) => s.id === 'sh-09')?.date).toBe('2026-11-30')
  })

  it('marks past shifts as Completed and running shifts as In Progress', () => {
    // Wednesday 10:30 -> today's 10:00–14:00 shift is running.
    const data = createDemoData(new Date(2026, 11, 2, 10, 30))
    expect(data.shifts.find((s) => s.id === 'sh-01')?.status).toBe('Completed')
    expect(data.shifts.find((s) => s.id === 'sh-05')?.status).toBe('In Progress')
    expect(data.shifts.find((s) => s.id === 'sh-06')?.status).toBe('Confirmed')
  })
})

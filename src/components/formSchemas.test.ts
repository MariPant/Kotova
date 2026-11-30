import { createDemoData } from '@/data/demoData'
import { employeeFormSchema, fromEmployeeFormValues, toEmployeeFormValues } from './employees/employeeFormSchema'
import { fromIncidentFormValues, incidentFormSchema, toIncidentFormValues } from './incidents/incidentFormSchema'
import { fromLocationFormValues, locationFormSchema, toLocationFormValues } from './locations/locationFormSchema'

/** Form validation (Zod): the first barrier against invalid data, before the store's business rules. */

const NOW = new Date(2026, 10, 29, 9, 0)
const data = createDemoData(NOW)
const errorsOf = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.success ? [] : result.error!.issues.map((i) => i.message)

describe('employee form', () => {
  const anna = data.employees[0]!

  it('round-trips an existing employee without changes', () => {
    const values = toEmployeeFormValues(anna, 37.5)
    expect(employeeFormSchema.safeParse(values).success).toBe(true)
    const { id: _id, absences: _a, ...input } = anna
    expect(fromEmployeeFormValues(values)).toEqual(input)
  })

  it('rejects missing skills, home outside the service area and an inverted working day', () => {
    const values = toEmployeeFormValues(anna, 37.5)
    const result = employeeFormSchema.safeParse({
      ...values,
      skills: [],
      lat: 61.5, // Tampere
      availability: { ...values.availability, mon: { enabled: true, start: '16:00', end: '07:00' } },
    })
    expect(errorsOf(result)).toEqual(
      expect.arrayContaining(['Select at least one skill.', 'Outside the service area.', 'End must be after start.']),
    )
  })

  it('ignores the times of a day off', () => {
    const values = toEmployeeFormValues(undefined, 37.5)
    const sunday = { enabled: false, start: '16:00', end: '07:00' }
    const parsed = employeeFormSchema.parse({
      ...values,
      fullName: 'New Person',
      homeAddress: 'Testikatu 1',
      skills: ['Office Cleaning'],
      availability: { ...values.availability, sun: sunday },
    })
    expect(fromEmployeeFormValues(parsed).availability.sun).toBeNull()
  })
})

describe('location form', () => {
  it('requires a regular cleaner for recurring customers (familiar-cleaner principle)', () => {
    const values = { ...toLocationFormValues(data.locations[0]), regularCleanerId: '' }
    expect(errorsOf(locationFormSchema.safeParse(values))).toEqual([
      expect.stringContaining('Recurring customers need a regular cleaner'),
    ])
    expect(locationFormSchema.safeParse({ ...values, recurring: false }).success).toBe(true)
  })

  it('converts form values back to the domain model', () => {
    const location = data.locations[0]!
    const { id: _id, ...input } = location
    expect(fromLocationFormValues(toLocationFormValues(location))).toEqual(input)
  })
})

describe('incident form', () => {
  it('stores the deadline as an ISO timestamp and empty links as null', () => {
    const values = {
      ...toIncidentFormValues(undefined, NOW),
      title: 'Broken key',
      deadlineDate: '2026-12-01',
      deadlineTime: '10:30',
    }
    const input = fromIncidentFormValues(incidentFormSchema.parse(values))
    expect(new Date(input.deadline)).toEqual(new Date(2026, 11, 1, 10, 30))
    expect(input).toMatchObject({ locationId: null, shiftId: null, employeeId: null })
  })

  it('rejects an invalid time', () => {
    const values = { ...toIncidentFormValues(undefined, NOW), title: 'Broken key', deadlineTime: '25:00' }
    expect(errorsOf(incidentFormSchema.safeParse(values))).toEqual(['Use HH:mm.'])
  })
})

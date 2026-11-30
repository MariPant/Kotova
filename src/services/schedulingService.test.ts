import { createDemoData } from '@/data/demoData'
import type { AppData, Employee, Location, Shift } from '@/types'
import { getWeeklyHours } from './employeeService'
import { normalizeShiftStatus, validateAssignment, validateShift, type ShiftDraft } from './schedulingService'

const NOW = new Date(2026, 10, 29, 9, 0) // scenario Monday = 30.11.2026
let data: AppData

beforeEach(() => {
  data = createDemoData(NOW)
})

const employee = (id: string) => data.employees.find((e) => e.id === id) as Employee
const scenarioShift = () => data.shifts.find((s) => s.id === 'sh-09') as Shift
/** Codes of all problems when assigning `employeeId` to the main scenario shift. */
const codesFor = (employeeId: string) =>
  validateAssignment(scenarioShift(), employee(employeeId), data).map((issue) => issue.code)

describe('validateAssignment on the main scenario (Pasila, Mon 07:00–12:00)', () => {
  it.each([
    ['emp-05', 'Sanna'],
    ['emp-06', 'Petri'],
    ['emp-07', 'Johanna (previous shift in Kallio ends 06:30)'],
    ['emp-04', 'Jari (far away, but valid)'],
  ])('accepts %s – %s', (id) => {
    expect(codesFor(id)).toEqual([])
  })

  it.each([
    ['emp-01', 'ABSENT'], // Anna: sick leave
    ['emp-11', 'ABSENT'], // Aino: vacation
    ['emp-10', 'OUTSIDE_AVAILABILITY'], // Kari: only 12:00–20:00
    ['emp-03', 'MISSING_SKILLS'], // Liisa: no Floor Care
    ['emp-12', 'MISSING_CERTIFICATIONS'], // Ville: no Occupational Safety Card
    ['emp-02', 'OVERLAP'], // Mikko: 08:00–11:00 Tikkurila
    ['emp-08', 'TRAVEL_TO_NEXT'], // Timo: 12:15 Järvenpää
    ['emp-09', 'MAX_WEEKLY_HOURS'], // Elina: 7 h + 5 h > 10 h
  ])('rejects %s with %s', (id, code) => {
    expect(codesFor(id)).toContain(code)
  })

  it('gives understandable messages', () => {
    const [issue] = validateAssignment(scenarioShift(), employee('emp-03'), data)
    expect(issue?.message).toBe('Missing required skills: Floor Care.')
  })
})

describe('availability', () => {
  it('rejects a day off', () => {
    // Elina works Mon–Thu only; scenario Monday + 4 = Friday.
    const friday: ShiftDraft = {
      ...scenarioShift(),
      id: undefined,
      date: '2026-12-04',
      startTime: '09:00',
      endTime: '10:00',
    }
    expect(validateAssignment(friday, employee('emp-09'), data).map((i) => i.code)).toContain('NOT_WORKING_DAY')
  })
})

describe('travel feasibility between consecutive shifts', () => {
  // Example from the brief: Shift A 07:00–10:00, Shift B 10:30–13:00.
  const far: Location = { ...createDemoData(NOW).locations[6]!, id: 'far' } // Järvenpää, ~67 min from Pasila
  const near: Location = { ...createDemoData(NOW).locations[3]!, id: 'near' } // Kallio, ~5 min from Pasila

  function setup(nextLocation: Location) {
    data.locations.push(nextLocation)
    const shiftA: Shift = {
      ...scenarioShift(),
      id: 'A',
      employeeId: 'emp-05',
      status: 'Confirmed',
      startTime: '07:00',
      endTime: '10:00',
    }
    data.shifts = [shiftA]
    const shiftB: ShiftDraft = {
      ...shiftA,
      id: undefined,
      locationId: nextLocation.id,
      startTime: '10:30',
      endTime: '13:00',
      requiredSkills: [],
      requiredCertifications: [],
    }
    return shiftB
  }

  it('rejects the next shift when travel time + buffer is longer than the gap', () => {
    const issues = validateAssignment(setup(far), employee('emp-05'), data)
    expect(issues.map((i) => i.code)).toEqual(['TRAVEL_FROM_PREVIOUS'])
    expect(issues[0]?.message).toContain('only 30 min between the shifts')
  })

  it('accepts the next shift when it is close enough', () => {
    expect(validateAssignment(setup(near), employee('emp-05'), data)).toEqual([])
  })

  it('uses the configurable travel buffer', () => {
    const shiftB = setup(near)
    data.settings = { ...data.settings, travelBufferMinutes: 28 } // 5 min travel + 28 min > 30 min gap
    expect(validateAssignment(shiftB, employee('emp-05'), data).map((i) => i.code)).toEqual(['TRAVEL_FROM_PREVIOUS'])
  })
})

describe('weekly hours', () => {
  it('sums hours in the ISO week and ignores the shift being edited', () => {
    expect(getWeeklyHours('emp-09', data.shifts, '2026-11-30')).toBe(7)
    expect(getWeeklyHours('emp-09', data.shifts, '2026-11-30', 'sh-18')).toBe(3)
  })

  it('does not count shifts that need replacement', () => {
    expect(getWeeklyHours('emp-01', data.shifts, '2026-11-30')).toBe(0)
  })
})

describe('validateShift', () => {
  it('rejects end time before start time', () => {
    const draft: ShiftDraft = { ...scenarioShift(), startTime: '12:00', endTime: '07:00' }
    expect(validateShift(draft, data).map((i) => i.code)).toEqual(['INVALID_TIME'])
  })

  it('allows unassigned shifts without assignment checks', () => {
    const draft: ShiftDraft = { ...scenarioShift(), id: undefined, employeeId: null, status: 'Open' }
    expect(validateShift(draft, data)).toEqual([])
  })

  it('validates the assigned employee', () => {
    const draft: ShiftDraft = { ...scenarioShift(), employeeId: 'emp-03', status: 'Confirmed' }
    expect(validateShift(draft, data).map((i) => i.code)).toEqual(['MISSING_SKILLS'])
  })
})

describe('normalizeShiftStatus', () => {
  const base = { ...createDemoData(NOW).shifts[0]! }
  it('sets Open without employee and Confirmed when an open shift gets one', () => {
    expect(normalizeShiftStatus({ ...base, employeeId: null, status: 'Confirmed' })).toBe('Open')
    expect(normalizeShiftStatus({ ...base, employeeId: 'emp-05', status: 'Open' })).toBe('Confirmed')
  })
  it('confirms a shift that needed replacement once a different employee is assigned', () => {
    const previous = { ...base, employeeId: 'emp-01', status: 'Needs Replacement' as const }
    expect(normalizeShiftStatus({ ...previous, employeeId: 'emp-05' }, previous)).toBe('Confirmed')
    expect(normalizeShiftStatus({ ...previous }, previous)).toBe('Needs Replacement')
  })
})

describe('boundaries (success and failure side by side)', () => {
  const D = '2026-11-30' // scenario Monday
  const tikkurila = (start: string, end: string): ShiftDraft => ({
    ...scenarioShift(),
    id: undefined,
    locationId: 'loc-05', // where Mikko works 08:00–11:00 (sh-11)
    date: D,
    startTime: start,
    endTime: end,
    requiredSkills: [],
    requiredCertifications: [],
  })
  const codes = (draft: ShiftDraft, id: string) => validateAssignment(draft, employee(id), data).map((i) => i.code)

  it('treats shifts that only touch (11:00 end / 11:00 start) as no overlap', () => {
    expect(codes(tikkurila('11:00', '12:00'), 'emp-02')).not.toContain('OVERLAP')
    expect(codes(tikkurila('10:30', '12:00'), 'emp-02')).toContain('OVERLAP')
  })

  it('allows reaching the weekly limit exactly, but not exceeding it', () => {
    // Elina has 7 h that week; the scenario shift is 5 h.
    data.employees = data.employees.map((e) => (e.id === 'emp-09' ? { ...e, maxWeeklyHours: 12 } : e))
    expect(codesFor('emp-09')).not.toContain('MAX_WEEKLY_HOURS') // 7 + 5 = 12
    data.employees = data.employees.map((e) => (e.id === 'emp-09' ? { ...e, maxWeeklyHours: 11.5 } : e))
    expect(codesFor('emp-09')).toContain('MAX_WEEKLY_HOURS') // 12 > 11.5
  })

  it('accepts a candidate once the missing skill or certification is added', () => {
    data.employees = data.employees.map((e) => (e.id === 'emp-03' ? { ...e, skills: [...e.skills, 'Floor Care'] } : e))
    expect(codesFor('emp-03')).not.toContain('MISSING_SKILLS')
    data.employees = data.employees.map((e) =>
      e.id === 'emp-12' ? { ...e, certifications: [...e.certifications, 'Occupational Safety Card'] } : e,
    )
    expect(codesFor('emp-12')).not.toContain('MISSING_CERTIFICATIONS')
  })
})

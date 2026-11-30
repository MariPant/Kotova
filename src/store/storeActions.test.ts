import { createMemoryRepository } from '@/services/storageService'
import type { ShiftDraft } from '@/services/schedulingService'
import { createAppStore } from './useAppStore'

const NOW = new Date(2026, 10, 29, 9, 0) // scenario Monday = 30.11.2026

function setup() {
  const repo = createMemoryRepository()
  const store = createAppStore(repo, () => NOW)
  return { store, repo, state: () => store.getState() }
}

const newShift = (overrides: Partial<ShiftDraft> = {}): ShiftDraft => ({
  locationId: 'loc-02',
  employeeId: 'emp-07',
  date: '2026-12-01',
  startTime: '13:00',
  endTime: '15:00',
  priority: 'Medium',
  status: 'Confirmed',
  requiredSkills: ['Regular Home Cleaning'],
  requiredCertifications: [],
  ...overrides,
})

describe('shift actions', () => {
  it('creates a valid shift, logs it and persists it', () => {
    const { state, repo } = setup()
    const result = state().createShift(newShift())
    expect(result.ok).toBe(true)
    expect(state().shifts).toHaveLength(25)
    expect(
      state()
        .activityLog.slice(0, 2)
        .map((e) => e.action),
    ).toEqual(['Employee Assigned', 'Shift Created'])
    expect(repo.saved?.shifts).toHaveLength(25)
  })

  it('never saves an invalid assignment', () => {
    const { state, repo } = setup()
    // Liisa lacks Floor Care for Pasila office.
    const result = state().createShift(
      newShift({ locationId: 'loc-01', employeeId: 'emp-03', requiredSkills: ['Office Cleaning', 'Floor Care'] }),
    )
    expect(result.ok).toBe(false)
    // Liisa also has a shift in Kerava until 12:00 that day, so travel time fails too.
    expect(!result.ok && result.errors).toContain('Missing required skills: Floor Care.')
    expect(state().shifts).toHaveLength(24)
    expect(repo.saved?.shifts).toHaveLength(24)
  })

  it('reassigns a shift and records it as Task Reassigned', () => {
    const { state } = setup()
    const shift = state().shifts.find((s) => s.id === 'sh-21')! // Sanna, Tikkurila Thu 08–11
    const result = state().updateShift(shift.id, { ...shift, employeeId: 'emp-06' })
    expect(result.ok).toBe(true)
    expect(state().shifts.find((s) => s.id === 'sh-21')?.employeeId).toBe('emp-06')
    expect(state().activityLog[0]?.action).toBe('Task Reassigned')
  })

  it('sets an unassigned shift to Open', () => {
    const { state } = setup()
    const result = state().createShift(newShift({ employeeId: null }))
    expect(result.ok && result.value.status).toBe('Open')
  })

  it('deletes a shift and unlinks incidents', () => {
    const { state } = setup()
    state().deleteShift('sh-24')
    expect(state().shifts.some((s) => s.id === 'sh-24')).toBe(false)
    expect(state().incidents.find((i) => i.id === 'inc-03')?.shiftId).toBeNull()
    expect(state().activityLog[0]?.action).toBe('Shift Deleted')
  })
})

describe('absence actions', () => {
  it('marks a sick employee’s upcoming shifts as Needs Replacement and opens incidents', () => {
    const { state } = setup()
    // Johanna sick on scenario Monday + Wednesday.
    const result = state().addAbsence('emp-07', { type: 'Sick Leave', from: '2026-11-30', to: '2026-12-02' })
    expect(result.ok && result.value.affectedShifts.map((s) => s.id)).toEqual(['sh-10', 'sh-19'])
    expect(state().shifts.find((s) => s.id === 'sh-10')?.status).toBe('Needs Replacement')

    const newIncidents = state().incidents.filter((i) => i.employeeId === 'emp-07' && i.type === 'Employee Absence')
    expect(newIncidents.map((i) => i.shiftId).sort()).toEqual(['sh-10', 'sh-19'])
    expect(state().activityLog.map((e) => e.action)).toContain('Employee Marked Sick')
  })

  it('rejects an end date before the start date', () => {
    const { state } = setup()
    const result = state().addAbsence('emp-07', { type: 'Sick Leave', from: '2026-12-02', to: '2026-11-30' })
    expect(result.ok).toBe(false)
  })
})

describe('location actions', () => {
  it('blocks deleting a location with upcoming shifts', () => {
    const { state } = setup()
    const result = state().deleteLocation('loc-01')
    expect(result.ok).toBe(false)
    expect(state().locations).toHaveLength(8)
  })

  it('deletes a location without upcoming shifts', () => {
    const { state } = setup()
    const location = state().createLocation({ ...state().locations[0]!, name: 'Temporary site' })
    expect(state().deleteLocation(location.id).ok).toBe(true)
    expect(state().locations.some((l) => l.id === location.id)).toBe(false)
  })
})

describe('settings', () => {
  it('updates settings and logs it', () => {
    const { state } = setup()
    state().updateSettings({ ...state().settings, costPerKm: 0.6 })
    expect(state().settings.costPerKm).toBe(0.6)
    expect(state().activityLog[0]?.action).toBe('Settings Updated')
  })
})

describe('assignReplacement (Smart Replacement confirmation)', () => {
  it('assigns the selected candidate and applies all side effects', () => {
    const { state, repo } = setup()
    const result = state().assignReplacement('sh-09', 'emp-07') // Johanna

    expect(result.ok).toBe(true)
    // 1–4: shift updated, absent employee removed, new one assigned, status Confirmed
    expect(state().shifts.find((s) => s.id === 'sh-09')).toMatchObject({ employeeId: 'emp-07', status: 'Confirmed' })
    // 5: incident resolved
    expect(state().incidents.find((i) => i.id === 'inc-01')?.status).toBe('Resolved')
    // 6: activity log
    const [first, second] = state().activityLog
    expect(second?.action).toBe('Employee Replaced')
    expect(second?.description).toContain('Anna Korhonen replaced by Johanna Koskinen')
    expect(first?.action).toBe('Incident Resolved')
    // persisted
    expect(repo.saved?.shifts.find((s) => s.id === 'sh-09')?.employeeId).toBe('emp-07')
  })

  it('refuses a rejected candidate and changes nothing', () => {
    const { state } = setup()
    const before = state().shifts
    const result = state().assignReplacement('sh-09', 'emp-03') // Liisa: no Floor Care
    expect(result).toEqual({ ok: false, errors: ['Missing required skills: Floor Care.'] })
    expect(state().shifts).toBe(before)
    expect(state().incidents.find((i) => i.id === 'inc-01')?.status).toBe('Open')
  })

  it('updates workloads, because they are derived from shifts', () => {
    const { state } = setup()
    state().assignReplacement('sh-09', 'emp-05') // Sanna, 5 h
    const sanna = state().shifts.filter(
      (s) => s.employeeId === 'emp-05' && s.date >= '2026-11-30' && s.date <= '2026-12-06',
    )
    expect(sanna.map((s) => s.id).sort()).toEqual(['sh-09', 'sh-21'])
  })

  it('cannot assign the same shift twice to the same person', () => {
    const { state } = setup()
    state().assignReplacement('sh-09', 'emp-07')
    expect(state().assignReplacement('sh-09', 'emp-07').ok).toBe(false)
  })
})

describe('incident actions', () => {
  const incidentInput = () => ({
    type: 'Urgent Cleaning Request' as const,
    title: 'Spilled paint in the lobby',
    description: '',
    employeeId: null,
    locationId: 'loc-05',
    shiftId: null,
    priority: 'High' as const,
    deadline: new Date(2026, 10, 29, 15, 0).toISOString(),
    assignedManager: 'Heidi Aalto',
    status: 'Open' as const,
  })

  it('creates an incident with the store clock, logs it and persists it', () => {
    const { state, repo } = setup()
    const incident = state().createIncident(incidentInput())
    expect(incident.createdAt).toBe(NOW.toISOString())
    expect(state().incidents[0]).toEqual(incident)
    expect(state().activityLog[0]).toMatchObject({ action: 'Incident Created', locationId: 'loc-05' })
    expect(repo.load()?.incidents[0]?.id).toBe(incident.id)
  })

  it('reassigns and resolves with dedicated log entries', () => {
    const { state } = setup()
    const { id, createdAt: _c, ...input } = state().incidents.find((i) => i.id === 'inc-02')!
    state().updateIncident(id, { ...input, assignedManager: 'Heidi Aalto' })
    expect(state().activityLog[0]?.action).toBe('Task Reassigned')

    state().updateIncident(id, { ...input, assignedManager: 'Heidi Aalto', status: 'Resolved' })
    const updated = state().incidents.find((i) => i.id === id)
    expect(updated).toMatchObject({ status: 'Resolved', assignedManager: 'Heidi Aalto', createdAt: _c })
    expect(state().activityLog[0]?.action).toBe('Incident Resolved')
  })

  it('does not write a log entry when nothing changed', () => {
    const { state } = setup()
    const before = state().activityLog.length
    const { id, createdAt: _c, ...input } = state().incidents[0]!
    state().updateIncident(id, input)
    expect(state().activityLog).toHaveLength(before)
  })
})

describe('invalid data is never saved', () => {
  it('rejects an invalid update and keeps the old shift', () => {
    const { state } = setup()
    const before = state().shifts.find((s) => s.id === 'sh-11')!
    const logLength = state().activityLog.length
    // Anna (emp-01) is on sick leave that Monday.
    const result = state().updateShift('sh-11', { ...before, employeeId: 'emp-01' })
    expect(result).toEqual({ ok: false, errors: [expect.stringContaining('Anna Korhonen is absent')] })
    expect(state().shifts.find((s) => s.id === 'sh-11')).toEqual(before)
    expect(state().activityLog).toHaveLength(logLength)
  })
})

describe('employee actions', () => {
  it('adds and updates an employee with Activity Log entries', () => {
    const { state } = setup()
    const { id: _id, absences: _a, ...input } = state().employees[0]!
    const added = state().addEmployee({ ...input, fullName: 'Test Person' })
    expect(state().employees.at(-1)).toMatchObject({ id: added.id, fullName: 'Test Person', absences: [] })
    expect(state().activityLog[0]).toMatchObject({ action: 'Employee Created', employeeId: added.id })

    state().updateEmployee(added.id, { ...input, fullName: 'Test Person Renamed' })
    expect(state().employees.find((e) => e.id === added.id)?.fullName).toBe('Test Person Renamed')
    expect(state().activityLog[0]?.action).toBe('Employee Updated')
  })
})

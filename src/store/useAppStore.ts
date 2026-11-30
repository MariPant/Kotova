import { create } from 'zustand'
import { createDemoData } from '@/data/demoData'
import { applyAbsence, describeAbsence, validateAbsence, type AbsenceInput } from '@/services/absenceService'
import { createActivityEntry, prependActivity, type ActivityInput } from '@/services/activityService'
import { describeIncidentChanges, describeShift, type IncidentInput } from '@/services/incidentService'
import { getLocationDeleteBlockers } from '@/services/locationService'
import { describeReplacement, findReplacementCandidates, type Candidate } from '@/services/replacementService'
import { normalizeShiftStatus, validateShift, type ShiftDraft } from '@/services/schedulingService'
import { createLocalStorageRepository, type DataRepository } from '@/services/storageService'
import type { ActivityLogEntry, AppData, AppSettings, Employee, Incident, Location, Shift } from '@/types'
import { createId } from '@/utils/idUtils'

/** Result of an action that can be rejected by business rules. */
export type ActionResult<T = undefined> = { ok: true; value: T } | { ok: false; errors: string[] }

export type EmployeeInput = Omit<Employee, 'id' | 'absences'>
export type LocationInput = Omit<Location, 'id'>

/**
 * Global application state.
 *
 * The store is the only place that changes data. Components call actions,
 * actions use the (pure) services for business rules, then update state and the Activity Log.
 * Every change is saved through the DataRepository automatically (see subscribe below).
 */
export interface AppState extends AppData {
  logActivity: (input: ActivityInput) => void
  resetDemoData: () => void

  createShift: (draft: ShiftDraft) => ActionResult<Shift>
  updateShift: (id: string, draft: ShiftDraft) => ActionResult<Shift>
  deleteShift: (id: string) => void
  /** Smart Replacement confirmation. Only eligible candidates can be assigned. */
  assignReplacement: (shiftId: string, employeeId: string) => ActionResult<Candidate>

  addEmployee: (input: EmployeeInput) => Employee
  updateEmployee: (id: string, input: EmployeeInput) => void
  addAbsence: (employeeId: string, input: AbsenceInput) => ActionResult<{ affectedShifts: Shift[] }>
  removeAbsence: (employeeId: string, absenceId: string) => void

  createLocation: (input: LocationInput) => Location
  updateLocation: (id: string, input: LocationInput) => void
  deleteLocation: (id: string) => ActionResult

  createIncident: (input: IncidentInput) => Incident
  /** Edit, change status, reassign or resolve. Incidents are never deleted — they are Cancelled (audit trail). */
  updateIncident: (id: string, input: IncidentInput) => void

  updateSettings: (settings: AppSettings) => void
}

/** Only the data part of the state (without functions) is persisted. */
export function selectData(state: AppState): AppData {
  return {
    schemaVersion: state.schemaVersion,
    employees: state.employees,
    locations: state.locations,
    shifts: state.shifts,
    incidents: state.incidents,
    activityLog: state.activityLog,
    settings: state.settings,
  }
}

const ok = <T>(value: T): ActionResult<T> => ({ ok: true, value })
const fail = (errors: string[]): { ok: false; errors: string[] } => ({ ok: false, errors })

/**
 * Factory so tests can create an isolated store with an in-memory repository and a fixed clock.
 * The app uses the single `useAppStore` instance created below.
 */
export function createAppStore(repository: DataRepository, clock: () => Date = () => new Date()) {
  const initialData = repository.load() ?? createDemoData(clock())

  const store = create<AppState>()((set, get) => {
    /** Builds log entries with the store clock. */
    const entry = (input: ActivityInput): ActivityLogEntry => createActivityEntry(input, clock())
    const withLog = (log: ActivityLogEntry[], ...inputs: ActivityInput[]) =>
      inputs.reduce((acc, input) => prependActivity(acc, entry(input)), log)

    const employeeName = (id: string | null) =>
      id ? (get().employees.find((e) => e.id === id)?.fullName ?? 'Unknown employee') : 'nobody'
    const locationOf = (id: string) => get().locations.find((l) => l.id === id)

    return {
      ...initialData,

      logActivity: (input) => set((state) => ({ activityLog: withLog(state.activityLog, input) })),

      resetDemoData: () => {
        const fresh = createDemoData(clock())
        set({
          ...fresh,
          activityLog: withLog(fresh.activityLog, {
            action: 'Demo Data Reset',
            description: 'Demo data restored to the original data set.',
          }),
        })
      },

      // ---------- Shifts ----------

      createShift: (draft) => {
        const state = get()
        const issues = validateShift(draft, state)
        if (issues.length > 0) return fail(issues.map((i) => i.message))

        const shift: Shift = { ...draft, id: createId('sh'), status: normalizeShiftStatus(draft) }
        const where = describeShift(shift, locationOf(shift.locationId))
        const logs: ActivityInput[] = [
          { action: 'Shift Created', description: `Shift created: ${where}.`, locationId: shift.locationId },
        ]
        if (shift.employeeId) {
          logs.push({
            action: 'Employee Assigned',
            description: `${employeeName(shift.employeeId)} assigned to ${where}.`,
            employeeId: shift.employeeId,
            locationId: shift.locationId,
          })
        }
        set({ shifts: [...state.shifts, shift], activityLog: withLog(state.activityLog, ...logs) })
        return ok(shift)
      },

      updateShift: (id, draft) => {
        const state = get()
        const previous = state.shifts.find((s) => s.id === id)
        if (!previous) return fail(['Shift not found.'])

        const candidate: ShiftDraft = { ...draft, id }
        const issues = validateShift(candidate, state)
        if (issues.length > 0) return fail(issues.map((i) => i.message))

        const shift: Shift = { ...candidate, id, status: normalizeShiftStatus(candidate, previous) }
        const where = describeShift(shift, locationOf(shift.locationId))
        const logs: ActivityInput[] = [
          {
            action: 'Shift Updated',
            description: `Shift updated: ${where}.`,
            employeeId: shift.employeeId,
            locationId: shift.locationId,
          },
        ]
        if (previous.employeeId !== shift.employeeId && shift.employeeId) {
          logs.push({
            action: previous.employeeId ? 'Task Reassigned' : 'Employee Assigned',
            description: previous.employeeId
              ? `${where} reassigned from ${employeeName(previous.employeeId)} to ${employeeName(shift.employeeId)}.`
              : `${employeeName(shift.employeeId)} assigned to ${where}.`,
            employeeId: shift.employeeId,
            locationId: shift.locationId,
          })
        }
        set({
          shifts: state.shifts.map((s) => (s.id === id ? shift : s)),
          activityLog: withLog(state.activityLog, ...logs),
        })
        return ok(shift)
      },

      deleteShift: (id) => {
        const state = get()
        const shift = state.shifts.find((s) => s.id === id)
        if (!shift) return
        set({
          shifts: state.shifts.filter((s) => s.id !== id),
          // Keep incidents, but drop the link to the deleted shift.
          incidents: state.incidents.map((i) => (i.shiftId === id ? { ...i, shiftId: null } : i)),
          activityLog: withLog(state.activityLog, {
            action: 'Shift Deleted',
            description: `Shift deleted: ${describeShift(shift, locationOf(shift.locationId))}.`,
            employeeId: shift.employeeId,
            locationId: shift.locationId,
          }),
        })
      },

      assignReplacement: (shiftId, employeeId) => {
        const state = get()
        // Re-run the engine at confirmation time: data may have changed since the list was shown.
        const result = findReplacementCandidates(shiftId, state)
        if (!result) return fail(['Shift not found.'])
        const candidate = result.candidates.find((c) => c.employee.id === employeeId)
        if (!candidate) {
          const rejection = result.rejected.find((r) => r.employee.id === employeeId)
          return fail(rejection ? rejection.issues.map((i) => i.message) : ['Employee is not an eligible candidate.'])
        }
        if (candidate.isCurrentAssignee)
          return fail([`${candidate.employee.fullName} is already assigned to this shift.`])

        const { shift, location } = result
        const previousEmployeeId = shift.employeeId
        const resolvedIncidents = state.incidents.filter(
          (i) => i.shiftId === shiftId && (i.status === 'Open' || i.status === 'In Progress'),
        )
        const logs: ActivityInput[] = [
          {
            action: previousEmployeeId ? 'Employee Replaced' : 'Employee Assigned',
            description: previousEmployeeId
              ? `${employeeName(previousEmployeeId)} replaced by ${describeReplacement(candidate, shift, location, state.settings.currency)}`
              : describeReplacement(candidate, shift, location, state.settings.currency),
            employeeId,
            locationId: location.id,
          },
          ...resolvedIncidents.map((i) => ({
            action: 'Incident Resolved' as const,
            description: `Incident "${i.title}" resolved: ${candidate.employee.fullName} covers the shift.`,
            employeeId,
            locationId: location.id,
          })),
        ]

        set({
          // 1–4: assign the selected employee (the absent one is removed) and confirm the shift.
          shifts: state.shifts.map((s) => (s.id === shiftId ? { ...s, employeeId, status: 'Confirmed' } : s)),
          // 5: close the related incident(s).
          incidents: state.incidents.map((i) => (resolvedIncidents.includes(i) ? { ...i, status: 'Resolved' } : i)),
          // 6: audit trail.
          activityLog: withLog(state.activityLog, ...logs),
        })
        // 7–9: dashboard, workloads and travel costs are derived from shifts, so they update automatically.
        return ok(candidate)
      },

      // ---------- Employees ----------

      addEmployee: (input) => {
        const employee: Employee = { ...input, id: createId('emp'), absences: [] }
        set((state) => ({
          employees: [...state.employees, employee],
          activityLog: withLog(state.activityLog, {
            action: 'Employee Created',
            description: `Employee ${employee.fullName} added.`,
            employeeId: employee.id,
          }),
        }))
        return employee
      },

      updateEmployee: (id, input) =>
        set((state) => ({
          employees: state.employees.map((e) => (e.id === id ? { ...e, ...input } : e)),
          activityLog: withLog(state.activityLog, {
            action: 'Employee Updated',
            description: `Employee ${input.fullName} updated.`,
            employeeId: id,
          }),
        })),

      addAbsence: (employeeId, input) => {
        const errors = validateAbsence(input)
        if (errors.length > 0) return fail(errors)
        const state = get()
        const employee = state.employees.find((e) => e.id === employeeId)
        if (!employee) return fail(['Employee not found.'])

        const result = applyAbsence(employee, input, state.shifts, state.locations, clock())
        const count = result.affectedShifts.length
        const logs: ActivityInput[] = [
          {
            action: input.type === 'Sick Leave' ? 'Employee Marked Sick' : 'Employee Updated',
            description: `${employee.fullName}: ${describeAbsence(input)}. ${count} shift${count === 1 ? '' : 's'} need${count === 1 ? 's' : ''} a replacement.`,
            employeeId,
          },
          ...result.newIncidents.map((incident) => ({
            action: 'Incident Created' as const,
            description: `Incident "${incident.title}" created with priority ${incident.priority}.`,
            employeeId,
            locationId: incident.locationId,
          })),
        ]
        set({
          employees: state.employees.map((e) => (e.id === employeeId ? result.employee : e)),
          shifts: result.shifts,
          incidents: [...result.newIncidents, ...state.incidents],
          activityLog: withLog(state.activityLog, ...logs),
        })
        return ok({ affectedShifts: result.affectedShifts })
      },

      removeAbsence: (employeeId, absenceId) =>
        set((state) => {
          const employee = state.employees.find((e) => e.id === employeeId)
          const absence = employee?.absences.find((a) => a.id === absenceId)
          if (!employee || !absence) return {}
          return {
            employees: state.employees.map((e) =>
              e.id === employeeId ? { ...e, absences: e.absences.filter((a) => a.id !== absenceId) } : e,
            ),
            activityLog: withLog(state.activityLog, {
              action: 'Employee Updated',
              description: `${employee.fullName}: absence removed (${describeAbsence(absence)}).`,
              employeeId,
            }),
          }
        }),

      // ---------- Locations ----------

      createLocation: (input) => {
        const location: Location = { ...input, id: createId('loc') }
        set((state) => ({
          locations: [...state.locations, location],
          activityLog: withLog(state.activityLog, {
            action: 'Location Created',
            description: `Location ${location.name} (${location.customerName}) added.`,
            locationId: location.id,
          }),
        }))
        return location
      },

      updateLocation: (id, input) =>
        set((state) => ({
          locations: state.locations.map((l) => (l.id === id ? { ...input, id } : l)),
          activityLog: withLog(state.activityLog, {
            action: 'Location Updated',
            description: `Location ${input.name} updated.`,
            locationId: id,
          }),
        })),

      deleteLocation: (id) => {
        const state = get()
        const location = state.locations.find((l) => l.id === id)
        if (!location) return fail(['Location not found.'])
        const blockers = getLocationDeleteBlockers(id, state.shifts)
        if (blockers.length > 0) {
          return fail([
            `${location.name} still has ${blockers.length} upcoming or open shift${blockers.length === 1 ? '' : 's'}. Delete or move them first.`,
          ])
        }
        const removedShiftIds = new Set(state.shifts.filter((s) => s.locationId === id).map((s) => s.id))
        set({
          locations: state.locations.filter((l) => l.id !== id),
          // Completed history of this location is removed with it; incidents keep their text but lose the links.
          shifts: state.shifts.filter((s) => s.locationId !== id),
          incidents: state.incidents.map((i) =>
            i.locationId === id || (i.shiftId && removedShiftIds.has(i.shiftId))
              ? { ...i, locationId: i.locationId === id ? null : i.locationId, shiftId: null }
              : i,
          ),
          activityLog: withLog(state.activityLog, {
            action: 'Location Deleted',
            description: `Location ${location.name} (${location.customerName}) deleted.`,
          }),
        })
        return ok(undefined)
      },

      // ---------- Incidents ----------

      createIncident: (input) => {
        const incident: Incident = { ...input, id: createId('inc'), createdAt: clock().toISOString() }
        set((state) => ({
          incidents: [incident, ...state.incidents],
          activityLog: withLog(state.activityLog, {
            action: 'Incident Created',
            description: `Incident "${incident.title}" created with priority ${incident.priority}, assigned to ${incident.assignedManager}.`,
            employeeId: incident.employeeId,
            locationId: incident.locationId,
          }),
        }))
        return incident
      },

      updateIncident: (id, input) => {
        const state = get()
        const previous = state.incidents.find((i) => i.id === id)
        if (!previous) return
        const logs = describeIncidentChanges(previous, input)
        if (logs.length === 0) return // nothing changed -> no empty log entries
        set({
          incidents: state.incidents.map((i) => (i.id === id ? { ...input, id, createdAt: previous.createdAt } : i)),
          activityLog: withLog(state.activityLog, ...logs),
        })
      },

      // ---------- Settings ----------

      updateSettings: (settings) =>
        set((state) => ({
          settings,
          activityLog: withLog(state.activityLog, {
            action: 'Settings Updated',
            description: `Settings updated (cost ${settings.costPerKm.toFixed(2)} EUR/km, road multiplier ${settings.roadDistanceMultiplier}, buffer ${settings.travelBufferMinutes} min).`,
          }),
        })),
    }
  })

  // Persist after every change. Saving the first state too means a fresh demo survives a refresh.
  repository.save(selectData(store.getState()))
  store.subscribe((state) => repository.save(selectData(state)))

  return store
}

export const useAppStore = createAppStore(createLocalStorageRepository())

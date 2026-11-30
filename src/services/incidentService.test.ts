import { createDemoData } from '@/data/demoData'
import type { AppData, Incident } from '@/types'
import {
  countIncidents,
  DEFAULT_INCIDENT_FILTERS,
  describeIncidentChanges,
  filterIncidents,
  getReplacementShift,
  isOverdue,
  sortIncidents,
  type IncidentInput,
} from './incidentService'

const NOW = new Date(2026, 10, 29, 9, 0) // Sunday; scenario Monday = 30.11.2026
let data: AppData

beforeEach(() => {
  data = createDemoData(NOW)
})

const incident = (id: string) => data.incidents.find((i) => i.id === id) as Incident
const ids = (list: Incident[]) => list.map((i) => i.id)
const inputOf = ({ id: _id, createdAt: _c, ...rest }: Incident): IncidentInput => rest

describe('overdue detection', () => {
  it('marks only active incidents past their deadline', () => {
    expect(isOverdue(incident('inc-03'), NOW)).toBe(true) // deadline yesterday 16:00
    expect(isOverdue(incident('inc-01'), NOW)).toBe(false) // deadline tomorrow 06:00
    expect(isOverdue(incident('inc-05'), NOW)).toBe(false) // past deadline, but Resolved
  })

  it('counts incidents per status', () => {
    expect(countIncidents(data.incidents, NOW)).toEqual({ open: 3, inProgress: 1, overdue: 1, closed: 1 })
  })
})

describe('filterIncidents', () => {
  const filter = (patch: Partial<typeof DEFAULT_INCIDENT_FILTERS>) =>
    ids(filterIncidents(data.incidents, { ...DEFAULT_INCIDENT_FILTERS, ...patch }, NOW))

  it('shows active incidents by default', () => {
    expect(filter({})).toEqual(['inc-01', 'inc-02', 'inc-03', 'inc-04'])
  })

  it('filters by overdue, priority, type, manager and text', () => {
    expect(filter({ status: 'overdue' })).toEqual(['inc-03'])
    expect(filter({ status: 'closed' })).toEqual(['inc-05'])
    expect(filter({ status: 'all', priority: 'Low' })).toEqual(['inc-04', 'inc-05'])
    expect(filter({ type: 'Employee Absence' })).toEqual(['inc-01'])
    expect(filter({ manager: 'Tuomas Kivelä' })).toEqual(['inc-02', 'inc-04'])
    expect(filter({ search: 'water LEAK' })).toEqual(['inc-02'])
  })
})

describe('sortIncidents', () => {
  it('sorts by deadline, by priority and by newest — closed incidents always last', () => {
    expect(ids(sortIncidents(data.incidents, 'Deadline'))).toEqual(['inc-03', 'inc-01', 'inc-02', 'inc-04', 'inc-05'])
    expect(ids(sortIncidents(data.incidents, 'Priority'))).toEqual(['inc-01', 'inc-02', 'inc-03', 'inc-04', 'inc-05'])
    expect(ids(sortIncidents(data.incidents, 'Newest'))).toEqual(['inc-01', 'inc-02', 'inc-04', 'inc-03', 'inc-05'])
  })
})

describe('getReplacementShift', () => {
  it('links active incidents to shifts that still need a cleaner', () => {
    expect(getReplacementShift(incident('inc-01'), data.shifts)?.id).toBe('sh-09') // Needs Replacement
    expect(getReplacementShift(incident('inc-03'), data.shifts)?.id).toBe('sh-24') // unassigned
    expect(getReplacementShift(incident('inc-04'), data.shifts)).toBeUndefined() // shift has a cleaner
  })

  it('offers nothing once the incident is closed', () => {
    expect(getReplacementShift({ ...incident('inc-01'), status: 'Cancelled' }, data.shifts)).toBeUndefined()
  })
})

describe('describeIncidentChanges (Activity Log entries)', () => {
  const before = () => incident('inc-02')

  it('logs a reassignment as "Task Reassigned"', () => {
    const logs = describeIncidentChanges(before(), { ...inputOf(before()), assignedManager: 'Heidi Aalto' })
    expect(logs).toEqual([
      expect.objectContaining({
        action: 'Task Reassigned',
        description: expect.stringContaining('from Tuomas Kivelä to Heidi Aalto'),
      }),
    ])
  })

  it('logs resolving as "Incident Resolved" and other edits as "Incident Updated"', () => {
    expect(
      describeIncidentChanges(before(), { ...inputOf(before()), status: 'Resolved' }).map((l) => l.action),
    ).toEqual(['Incident Resolved'])
    const edit = describeIncidentChanges(before(), {
      ...inputOf(before()),
      priority: 'Critical',
      status: 'In Progress',
    })
    expect(edit).toHaveLength(1)
    expect(edit[0]?.description).toContain('priority High → Critical, status Open → In Progress')
  })

  it('logs nothing when nothing changed', () => {
    expect(describeIncidentChanges(before(), inputOf(before()))).toEqual([])
  })
})

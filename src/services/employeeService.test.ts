import { createDemoData } from '@/data/demoData'
import type { AppData, Employee } from '@/types'
import { getEmployeeStatus, getInitials } from './employeeService'

const NOW = new Date(2026, 10, 29, 9, 0) // Sunday; scenario Monday = 30.11.2026
let data: AppData

beforeEach(() => {
  data = createDemoData(NOW)
})

const employee = (id: string) => data.employees.find((e) => e.id === id) as Employee

describe('getEmployeeStatus (derived, never stored)', () => {
  const mondayAt = (hour: number) => new Date(2026, 10, 30, hour, 0)

  it('returns the absence type on absence days', () => {
    expect(getEmployeeStatus(employee('emp-01'), data.shifts, mondayAt(8))).toBe('Sick Leave')
    expect(getEmployeeStatus(employee('emp-11'), data.shifts, mondayAt(8))).toBe('On Vacation')
  })

  it('returns Working during a shift and Available outside it', () => {
    // Mikko works 08:00–11:00 on Monday (sh-11).
    expect(getEmployeeStatus(employee('emp-02'), data.shifts, mondayAt(9))).toBe('Working')
    expect(getEmployeeStatus(employee('emp-02'), data.shifts, mondayAt(12))).toBe('Available')
  })

  it('returns Unavailable for inactive employees', () => {
    expect(getEmployeeStatus({ ...employee('emp-02'), active: false }, data.shifts, mondayAt(9))).toBe('Unavailable')
  })
})

describe('getInitials', () => {
  it('uses the first letters of the first two names', () => {
    expect(getInitials('Anna Korhonen')).toBe('AK')
    expect(getInitials('  Elina   Hämäläinen ')).toBe('EH')
  })
})

import { createDemoData } from '@/data/demoData'
import {
  getDashboardStats,
  getDefaultWorkloadWeek,
  getTravelOverview,
  getUrgentIssues,
  getWeeklyWorkload,
} from './dashboardService'

const NOW = new Date(2026, 10, 29, 9, 0) // Sunday; scenario Monday 30.11.2026

describe('dashboard statistics', () => {
  it('counts the demo data correctly', () => {
    const stats = getDashboardStats(createDemoData(NOW), NOW)
    expect(stats).toEqual({
      totalEmployees: 12,
      availableEmployees: 10, // Anna (sick) and Aino (vacation) are away today
      todaysShifts: 4,
      unassignedShifts: 4, // 3 open + 1 needs replacement
      activeIncidents: 4,
      completedTasks: 4,
    })
  })

  it('updates when data changes', () => {
    const data = createDemoData(NOW)
    data.shifts = data.shifts.filter((s) => s.employeeId !== null)
    expect(getDashboardStats(data, NOW).unassignedShifts).toBe(1)
  })
})

describe('urgent issues', () => {
  it('lists the replacement, unassigned shifts and the overdue incident – overdue first', () => {
    const issues = getUrgentIssues(createDemoData(NOW), NOW)
    expect(issues[0]).toMatchObject({ kind: 'incident', overdue: true })
    expect(issues.some((i) => i.kind === 'replacement' && i.shift.id === 'sh-09')).toBe(true)
    // The absence incident for sh-09 is not listed twice.
    expect(issues.some((i) => i.kind === 'incident' && i.incident.shiftId === 'sh-09')).toBe(false)
  })
})

describe('weekly workload and travel', () => {
  it('defaults to the coming week on weekends', () => {
    expect(getDefaultWorkloadWeek(NOW)).toBe('2026-12-06')
    expect(getDefaultWorkloadWeek(new Date(2026, 11, 2))).toBe('2026-12-02')
  })

  it('sums hours per employee in the week, busiest first', () => {
    const rows = getWeeklyWorkload(createDemoData(NOW), '2026-11-30')
    expect(rows[0]?.employee.id).toBe('emp-06') // Petri: 3 h + 6 h
    expect(rows[0]?.hours).toBe(9)
    expect(rows.find((r) => r.employee.id === 'emp-09')?.hours).toBe(7) // Elina: 3 h + 4 h
    expect(rows.find((r) => r.employee.id === 'emp-07')?.hours).toBe(4.5) // Johanna: 1.5 h + 3 h
    expect(rows.find((r) => r.employee.id === 'emp-01')?.hours).toBe(0) // Anna's shift needs replacement
  })

  it('estimates travel cost for assigned shifts of the week', () => {
    const data = createDemoData(NOW)
    const overview = getTravelOverview(data, '2026-11-30')
    expect(overview.shiftCount).toBe(13) // 16 shifts in the week − 2 unassigned − 1 needing replacement
    expect(overview.totalCost).toBeCloseTo(overview.totalRoadKm * 0.53, 6)
    expect(overview.mostExpensive).toHaveLength(3)

    // Cost follows the setting.
    data.settings.costPerKm = 1.06
    expect(getTravelOverview(data, '2026-11-30').totalCost).toBeCloseTo(overview.totalCost * 2, 6)
  })
})

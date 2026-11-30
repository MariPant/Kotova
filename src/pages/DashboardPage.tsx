import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { addDays, format } from 'date-fns'
import { useShallow } from 'zustand/react/shallow'
import { CalendarCheck, CalendarDays, CalendarX, CheckCircle2, TriangleAlert, UserCheck, Users } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { ShiftRow } from '@/components/common/ShiftRow'
import { EmployeeStatusBadge } from '@/components/common/StatusBadge'
import { Panel } from '@/components/dashboard/Panel'
import { StatCard } from '@/components/dashboard/StatCard'
import { TravelCostOverview } from '@/components/dashboard/TravelCostOverview'
import { UrgentIssues } from '@/components/dashboard/UrgentIssues'
import { WorkloadChart } from '@/components/dashboard/WorkloadChart'
import { OperationsMap } from '@/components/map/OperationsMap'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useNow } from '@/hooks/useNow'
import {
  getAvailabilitySummary,
  getDashboardStats,
  getDefaultWorkloadWeek,
  getTodaysShifts,
  getTravelOverview,
  getUpcomingShifts,
  getUrgentIssues,
  getWeeklyWorkload,
} from '@/services/dashboardService'
import { getWeekRange } from '@/services/employeeService'
import { selectData, useAppStore } from '@/store/useAppStore'
import { EMPLOYEE_STATUSES, type Shift } from '@/types'
import { formatDate, formatDateTime, fromDateKey, toDateKey } from '@/utils/dateUtils'

export function DashboardPage() {
  const now = useNow()
  const navigate = useNavigate()
  // useShallow: re-render only when one of the data collections actually changes.
  const data = useAppStore(useShallow(selectData))

  const thisWeek = toDateKey(now)
  const nextWeek = toDateKey(addDays(now, 7))
  const [week, setWeek] = useState(() => (getDefaultWorkloadWeek(now) === thisWeek ? 'this' : 'next'))
  const weekDate = week === 'this' ? thisWeek : nextWeek
  const range = getWeekRange(weekDate)

  const view = useMemo(
    () => ({
      stats: getDashboardStats(data, now),
      urgent: getUrgentIssues(data, now),
      today: getTodaysShifts(data.shifts, now),
      upcoming: getUpcomingShifts(data.shifts, now),
      availability: getAvailabilitySummary(data.employees, data.shifts, now),
      workload: getWeeklyWorkload(data, weekDate),
      travel: getTravelOverview(data, weekDate),
    }),
    [data, now, weekDate],
  )

  const employeeOf = (id: string | null) => data.employees.find((e) => e.id === id)
  const locationOf = (id: string | null) => data.locations.find((l) => l.id === id)
  const openShift = (shift: Shift) => navigate(`/schedule?view=day&date=${shift.date}&shift=${shift.id}`)
  const absent = [
    ...view.availability['Sick Leave'],
    ...view.availability['On Vacation'],
    ...view.availability.Unavailable,
  ]

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`${format(now, 'EEEE')} ${formatDate(now)} — today’s cleaning operations at a glance.`}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Employees" value={view.stats.totalEmployees} icon={Users} to="/employees" />
        <StatCard
          label="Available Employees"
          value={view.stats.availableEmployees}
          icon={UserCheck}
          to="/employees"
          hint={`${absent.length} absent today`}
        />
        <StatCard
          label="Today’s Shifts"
          value={view.stats.todaysShifts}
          icon={CalendarDays}
          to={`/schedule?view=day&date=${thisWeek}`}
        />
        <StatCard
          label="Unassigned Shifts"
          value={view.stats.unassignedShifts}
          icon={CalendarX}
          to="/schedule?view=week"
          attention={view.stats.unassignedShifts > 0}
          hint={view.stats.unassignedShifts > 0 ? 'Need a cleaner' : 'All covered'}
        />
        <StatCard
          label="Active Incidents"
          value={view.stats.activeIncidents}
          icon={TriangleAlert}
          to="/incidents"
          attention={view.stats.activeIncidents > 0}
        />
        <StatCard label="Completed Tasks" value={view.stats.completedTasks} icon={CheckCircle2} to="/activity" />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-3">
        <Panel
          title="Urgent Issues"
          description="Replacements, unassigned shifts (next 7 days) and overdue or high-priority incidents."
          className="xl:col-span-2"
        >
          <UrgentIssues issues={view.urgent} employeeOf={employeeOf} locationOf={locationOf} />
        </Panel>

        <Panel
          title="Employee Availability"
          description="Status right now"
          link={{ to: '/employees', label: 'Employees' }}
        >
          <ul className="mb-4 grid grid-cols-2 gap-2">
            {EMPLOYEE_STATUSES.map((status) => (
              <li key={status} className="flex items-center justify-between rounded-md bg-muted px-3 py-2">
                <EmployeeStatusBadge status={status} />
                <span className="font-heading text-lg font-bold text-primary tabular-nums">
                  {view.availability[status].length}
                </span>
              </li>
            ))}
          </ul>
          {absent.length > 0 && (
            <>
              <h3 className="mb-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">Absent today</h3>
              <ul className="space-y-1 text-sm">
                {absent.map((e) => (
                  <li key={e.id}>{e.fullName}</li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Today’s Schedule" link={{ to: `/schedule?view=day&date=${thisWeek}`, label: 'Day view' }}>
          {view.today.length === 0 ? (
            <p className="text-sm text-muted-foreground">No shifts today.</p>
          ) : (
            <div className="space-y-2">
              {view.today.map((s) => (
                <ShiftRow
                  key={s.id}
                  shift={s}
                  hideDate
                  location={locationOf(s.locationId)}
                  employee={employeeOf(s.employeeId)}
                  onClick={() => openShift(s)}
                />
              ))}
            </div>
          )}
        </Panel>
        <Panel title="Upcoming Shifts" link={{ to: '/schedule?view=week', label: 'Schedule' }}>
          {view.upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming shifts.</p>
          ) : (
            <div className="space-y-2">
              {view.upcoming.map((s) => (
                <ShiftRow
                  key={s.id}
                  shift={s}
                  location={locationOf(s.locationId)}
                  employee={employeeOf(s.employeeId)}
                  onClick={() => openShift(s)}
                />
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Operations Map"
        description="Customer locations, employee homes and who is working right now. Click a legend item to hide it."
        link={{ to: '/locations', label: 'Locations' }}
        className="mb-6"
      >
        <OperationsMap data={data} />
      </Panel>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-bold text-primary">
          Week {format(fromDateKey(range.start), 'I')}: {formatDate(range.start)} – {formatDate(range.end)}
        </h2>
        <Tabs value={week} onValueChange={setWeek}>
          <TabsList>
            <TabsTrigger value="this">This week</TabsTrigger>
            <TabsTrigger value="next">Next week</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Weekly Workload" description="Scheduled hours per employee vs. their weekly limit">
          <WorkloadChart rows={view.workload} />
        </Panel>
        <Panel title="Travel Cost Overview" description={`${view.travel.shiftCount} assigned shifts this week`}>
          <TravelCostOverview
            overview={view.travel}
            locationOf={locationOf}
            currency={data.settings.currency}
            multiplier={data.settings.roadDistanceMultiplier}
          />
        </Panel>
      </div>

      <Panel title="Recent Activity" link={{ to: '/activity', label: 'Activity Log' }}>
        <ol className="divide-y">
          {data.activityLog.slice(0, 6).map((entry) => (
            <li key={entry.id} className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0 sm:flex-row sm:gap-4">
              <span className="w-36 shrink-0 text-xs text-muted-foreground tabular-nums">
                {formatDateTime(entry.timestamp)}
              </span>
              <span className="w-44 shrink-0 text-sm font-semibold text-primary">
                <CalendarCheck aria-hidden="true" className="mr-1 inline size-3.5 text-secondary" />
                {entry.action}
              </span>
              <span className="text-sm">{entry.description}</span>
            </li>
          ))}
        </ol>
      </Panel>
    </>
  )
}

import { LayoutDashboard } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { useAppStore } from '@/store/useAppStore'
import { formatDateTime } from '@/utils/dateUtils'

export function DashboardPage() {
  // Each selector returns a primitive, so the component re-renders only when that value changes.
  const employeeCount = useAppStore((s) => s.employees.length)
  const locationCount = useAppStore((s) => s.locations.length)
  const shiftCount = useAppStore((s) => s.shifts.length)
  const activeIncidentCount = useAppStore(
    (s) => s.incidents.filter((i) => i.status === 'Open' || i.status === 'In Progress').length,
  )
  const lastActivity = useAppStore((s) => s.activityLog[0])

  const stats = [
    { label: 'Employees', value: employeeCount },
    { label: 'Locations', value: locationCount },
    { label: 'Shifts', value: shiftCount },
    { label: 'Active incidents', value: activeIncidentCount },
  ]

  return (
    <>
      <PageHeader title="Dashboard" description="Overview of today’s cleaning operations." />

      {/* Temporary data check for Phase 3a; replaced by the real dashboard in Phase 3b. */}
      <section aria-label="Demo data" className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border bg-card p-4">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-1 font-heading text-3xl font-extrabold text-primary">{stat.value}</p>
          </div>
        ))}
      </section>
      {lastActivity && (
        <p className="mb-6 text-sm text-muted-foreground">
          Last activity: <span className="font-medium text-foreground">{lastActivity.action}</span> —{' '}
          {lastActivity.description} ({formatDateTime(lastActivity.timestamp)})
        </p>
      )}

      <EmptyState
        icon={LayoutDashboard}
        title="Dashboard is being built"
        description="Statistics, today’s schedule and charts are implemented in Phase 3b."
      />
    </>
  )
}

import { Link } from 'react-router'
import { AlertTriangle, CalendarPlus, CheckCircle2, Clock, Sparkles } from 'lucide-react'
import { PriorityBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import type { UrgentIssue } from '@/services/dashboardService'
import type { Employee, Location } from '@/types'
import { formatDate, formatDateTime } from '@/utils/dateUtils'

interface UrgentIssuesProps {
  issues: UrgentIssue[]
  employeeOf: (id: string | null) => Employee | undefined
  locationOf: (id: string | null) => Location | undefined
}

export function UrgentIssues({ issues, employeeOf, locationOf }: UrgentIssuesProps) {
  if (issues.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-success-strong">
        <CheckCircle2 aria-hidden="true" className="size-4" /> Nothing urgent — all upcoming shifts are covered.
      </p>
    )
  }

  return (
    <ul className="divide-y">
      {issues.map((issue) => {
        if (issue.kind === 'incident') {
          const { incident, overdue } = issue
          return (
            <li key={incident.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
              <AlertTriangle aria-hidden="true" className="hidden size-5 shrink-0 text-warning sm:block" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">{incident.title}</p>
                <p className="text-xs text-muted-foreground">
                  {incident.type} · {locationOf(incident.locationId)?.name ?? 'No location'} ·{' '}
                  <span className={overdue ? 'font-semibold text-danger-strong' : ''}>
                    {overdue ? 'Overdue since' : 'Deadline'} {formatDateTime(incident.deadline)}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {overdue && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-danger px-2 py-0.5 text-xs font-semibold text-white">
                    <Clock aria-hidden="true" className="size-3" /> Overdue
                  </span>
                )}
                <PriorityBadge priority={incident.priority} />
                <Button size="sm" variant="outline" asChild>
                  <Link to={`/incidents?incident=${incident.id}`}>Open</Link>
                </Button>
              </div>
            </li>
          )
        }

        const { shift } = issue
        const location = locationOf(shift.locationId)
        const absent = employeeOf(shift.employeeId)
        const when = `${formatDate(shift.date)} ${shift.startTime}–${shift.endTime}`
        return (
          <li key={shift.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
            <AlertTriangle aria-hidden="true" className="hidden size-5 shrink-0 text-danger sm:block" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                {issue.kind === 'replacement'
                  ? `Replacement needed — ${location?.name}`
                  : `Unassigned shift — ${location?.name}`}
              </p>
              <p className="text-xs text-muted-foreground">
                {when}
                {issue.kind === 'replacement' && absent ? ` · ${absent.fullName} is absent` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={shift.priority} />
              {issue.kind === 'replacement' ? (
                <Button size="sm" asChild>
                  <Link to={`/replacement/${shift.id}`}>
                    <Sparkles /> Find replacement
                  </Link>
                </Button>
              ) : (
                <Button size="sm" variant="outline" asChild>
                  <Link to={`/schedule?view=day&date=${shift.date}&shift=${shift.id}`}>
                    <CalendarPlus /> Assign
                  </Link>
                </Button>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

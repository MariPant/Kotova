import { Clock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { isOverdue } from '@/services/incidentService'
import type { Incident } from '@/types'
import { formatDateTime } from '@/utils/dateUtils'

/** "Deadline 30.11.2026 06:00", or a red "Overdue since …" for active incidents past their deadline. */
export function IncidentDeadline({ incident, now, className }: { incident: Incident; now: Date; className?: string }) {
  const overdue = isOverdue(incident, now)
  return (
    <span className={cn('inline-flex items-center gap-1', overdue && 'font-semibold text-danger-strong', className)}>
      <Clock aria-hidden="true" className="size-3.5" />
      {overdue ? 'Overdue since' : 'Deadline'} {formatDateTime(incident.deadline)}
    </span>
  )
}

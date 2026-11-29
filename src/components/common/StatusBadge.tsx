import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { EmployeeStatus, IncidentStatus, Priority, ShiftStatus } from '@/types'

/**
 * Colour rules for all status badges in one place.
 * Brand blue = normal/planned, green = done/available, amber = in progress/attention, red = problem.
 */
const TONES = {
  neutral: 'bg-muted text-muted-foreground border-border',
  brand: 'bg-secondary-soft text-secondary border-secondary/20',
  success: 'bg-success/10 text-success-strong border-success/25',
  warning: 'bg-warning/15 text-warning-strong border-warning/30',
  danger: 'bg-danger/10 text-danger-strong border-danger/25',
  dangerSolid: 'bg-danger text-white border-danger',
} as const
type Tone = keyof typeof TONES

const SHIFT_TONE: Record<ShiftStatus, Tone> = {
  Open: 'neutral',
  Confirmed: 'brand',
  'In Progress': 'warning',
  Completed: 'success',
  'Needs Replacement': 'danger',
}

const EMPLOYEE_TONE: Record<EmployeeStatus, Tone> = {
  Available: 'success',
  Working: 'brand',
  'Sick Leave': 'danger',
  Unavailable: 'neutral',
  'On Vacation': 'warning',
}

const PRIORITY_TONE: Record<Priority, Tone> = {
  Low: 'neutral',
  Medium: 'brand',
  High: 'warning',
  Critical: 'dangerSolid',
}

const INCIDENT_TONE: Record<IncidentStatus, Tone> = {
  Open: 'danger',
  'In Progress': 'warning',
  Resolved: 'success',
  Cancelled: 'neutral',
}

function Pill({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function ShiftStatusBadge({ status }: { status: ShiftStatus }) {
  return <Pill tone={SHIFT_TONE[status]}>{status}</Pill>
}

export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  return <Pill tone={EMPLOYEE_TONE[status]}>{status}</Pill>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Pill tone={PRIORITY_TONE[priority]}>{priority}</Pill>
}

export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  return <Pill tone={INCIDENT_TONE[status]}>{status}</Pill>
}

/** "Urgent" marker for critical shifts or overdue items. */
export function UrgentBadge({ label = 'Urgent' }: { label?: string }) {
  return (
    <Pill tone="dangerSolid">
      <AlertTriangle aria-hidden="true" className="size-3" />
      {label}
    </Pill>
  )
}

/** Small neutral chip for skills, certifications, areas. */
export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn('inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground/80', className)}
    >
      {children}
    </span>
  )
}

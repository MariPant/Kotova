import { cn } from '@/lib/utils'
import type { Employee, Location, Shift } from '@/types'
import { formatDate } from '@/utils/dateUtils'
import { ShiftStatusBadge, UrgentBadge } from './StatusBadge'

interface ShiftRowProps {
  shift: Shift
  location?: Location
  employee?: Employee
  /** Hide the date (e.g. inside a list that is already grouped by day). */
  hideDate?: boolean
  showEmployee?: boolean
  onClick?: () => void
}

/** Compact one-line shift summary used in lists (dashboard, employee and location details). */
export function ShiftRow({ shift, location, employee, hideDate, showEmployee = true, onClick }: ShiftRowProps) {
  const content = (
    <>
      <div className="w-24 shrink-0 text-sm">
        {!hideDate && <p className="font-medium text-foreground">{formatDate(shift.date)}</p>}
        <p className={cn('tabular-nums text-muted-foreground', hideDate && 'font-medium text-foreground')}>
          {shift.startTime}–{shift.endTime}
        </p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-primary">{location?.name ?? 'Unknown location'}</p>
        {showEmployee && (
          <p
            className={cn('truncate text-xs', employee ? 'text-muted-foreground' : 'font-semibold text-danger-strong')}
          >
            {employee ? employee.fullName : 'Unassigned'}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-1">
        {shift.priority === 'Critical' && <UrgentBadge />}
        <ShiftStatusBadge status={shift.status} />
      </div>
    </>
  )

  const className = 'flex w-full items-center gap-3 rounded-md border bg-card px-3 py-2.5 text-left'
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(className, 'transition-colors hover:border-secondary/40 hover:bg-secondary-soft/40')}
    >
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  )
}

import { addDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from 'date-fns'
import { CalendarX } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { ShiftStatusBadge, UrgentBadge } from '@/components/common/StatusBadge'
import { cn } from '@/lib/utils'
import type { DateKey, Employee, Location, Shift, ShiftStatus } from '@/types'
import { fromDateKey, toDateKey } from '@/utils/dateUtils'

/** Lookup helpers passed down from the page, so views don't each subscribe to the store. */
export interface CalendarProps {
  shifts: Shift[]
  employeeOf: (id: string | null) => Employee | undefined
  locationOf: (id: string) => Location | undefined
  onOpenShift: (shift: Shift) => void
  today: DateKey
}

const STATUS_BORDER: Record<ShiftStatus, string> = {
  Open: 'border-l-muted-foreground/40',
  Confirmed: 'border-l-secondary',
  'In Progress': 'border-l-warning',
  Completed: 'border-l-success',
  'Needs Replacement': 'border-l-danger',
}

const shiftsOn = (shifts: Shift[], date: DateKey) =>
  shifts.filter((s) => s.date === date).sort((a, b) => a.startTime.localeCompare(b.startTime))

/** Compact shift card used in the week view. */
function ShiftCard({
  shift,
  employee,
  location,
  onOpen,
}: {
  shift: Shift
  employee?: Employee
  location?: Location
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'w-full rounded-md border border-l-4 bg-card px-2 py-1.5 text-left text-xs transition-colors hover:bg-secondary-soft/50',
        STATUS_BORDER[shift.status],
      )}
    >
      <p className="font-semibold tabular-nums">
        {shift.startTime}–{shift.endTime}
      </p>
      <p className="truncate font-medium text-primary">{location?.name}</p>
      <p className={cn('truncate', employee ? 'text-muted-foreground' : 'font-semibold text-danger-strong')}>
        {employee?.fullName ?? 'Unassigned'}
      </p>
      {shift.status === 'Needs Replacement' && (
        <p className="mt-0.5 font-semibold text-danger-strong">Needs replacement</p>
      )}
    </button>
  )
}

export function DayView({ date, ...props }: CalendarProps & { date: DateKey }) {
  const dayShifts = shiftsOn(props.shifts, date)
  if (dayShifts.length === 0) {
    return (
      <EmptyState icon={CalendarX} title="No shifts on this day" description="Create a shift or change the filters." />
    )
  }
  return (
    <ol className="space-y-2">
      {dayShifts.map((shift) => {
        const employee = props.employeeOf(shift.employeeId)
        const location = props.locationOf(shift.locationId)
        return (
          <li key={shift.id}>
            <button
              type="button"
              onClick={() => props.onOpenShift(shift)}
              className={cn(
                'flex w-full flex-col gap-2 rounded-lg border border-l-4 bg-card p-4 text-left transition-colors hover:bg-secondary-soft/40 sm:flex-row sm:items-center',
                STATUS_BORDER[shift.status],
              )}
            >
              <div className="w-28 shrink-0 font-heading text-lg font-bold tabular-nums text-primary">
                {shift.startTime}–{shift.endTime}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-primary">{location?.name}</p>
                <p className="text-sm text-muted-foreground">
                  {location?.customerName} · {location?.area}
                </p>
              </div>
              <div className="w-44 text-sm">
                {employee ? employee.fullName : <span className="font-semibold text-danger-strong">Unassigned</span>}
              </div>
              <div className="flex gap-1">
                {shift.priority === 'Critical' && <UrgentBadge />}
                <ShiftStatusBadge status={shift.status} />
              </div>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

export function WeekView({ date, ...props }: CalendarProps & { date: DateKey }) {
  const monday = startOfWeek(fromDateKey(date), { weekStartsOn: 1 })
  const days = Array.from({ length: 7 }, (_, i) => toDateKey(addDays(monday, i)))
  return (
    <div className="grid gap-3 md:grid-cols-7 md:gap-2">
      {days.map((day) => {
        const dayShifts = shiftsOn(props.shifts, day)
        const isToday = day === props.today
        return (
          <section key={day} aria-label={format(fromDateKey(day), 'EEEE dd.MM.yyyy')} className="min-w-0">
            <header
              className={cn(
                'mb-2 rounded-md px-2 py-1.5 text-center text-sm',
                isToday ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground',
              )}
            >
              <span className="font-semibold">{format(fromDateKey(day), 'EEE')}</span>{' '}
              <span className={isToday ? '' : 'text-muted-foreground'}>{format(fromDateKey(day), 'dd.MM.')}</span>
            </header>
            <div className="space-y-2">
              {dayShifts.length === 0 && <p className="py-2 text-center text-xs text-muted-foreground">—</p>}
              {dayShifts.map((shift) => (
                <ShiftCard
                  key={shift.id}
                  shift={shift}
                  employee={props.employeeOf(shift.employeeId)}
                  location={props.locationOf(shift.locationId)}
                  onOpen={() => props.onOpenShift(shift)}
                />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

const MAX_CHIPS = 3

export function MonthView({
  date,
  onSelectDay,
  ...props
}: CalendarProps & { date: DateKey; onSelectDay: (day: DateKey) => void }) {
  const month = fromDateKey(date)
  const first = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const last = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const days: DateKey[] = []
  for (let d = first; d <= last; d = addDays(d, 1)) days.push(toDateKey(d))

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="grid grid-cols-7 border-b bg-muted text-center text-xs font-semibold text-muted-foreground">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d} className="py-2">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dayShifts = shiftsOn(props.shifts, day)
          const inMonth = fromDateKey(day).getMonth() === month.getMonth()
          const needsAttention = dayShifts.some((s) => s.status === 'Needs Replacement' || s.employeeId === null)
          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelectDay(day)}
              aria-label={`${format(fromDateKey(day), 'dd.MM.yyyy')}: ${dayShifts.length} shifts`}
              className={cn(
                'flex min-h-24 flex-col items-stretch justify-start border-r border-b p-1.5 text-left transition-colors hover:bg-secondary-soft/40 [&:nth-child(7n)]:border-r-0',
                !inMonth && 'bg-muted/50 text-muted-foreground',
              )}
            >
              <span className="flex items-center gap-1">
                <span
                  className={cn(
                    'inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold',
                    day === props.today && 'bg-primary text-primary-foreground',
                  )}
                >
                  {fromDateKey(day).getDate()}
                </span>
                {needsAttention && (
                  <span className="inline-block size-2 rounded-full bg-danger" title="Needs attention" />
                )}
              </span>
              <div className="mt-1 hidden space-y-0.5 sm:block">
                {dayShifts.slice(0, MAX_CHIPS).map((s) => (
                  <p
                    key={s.id}
                    className={cn('truncate rounded border-l-2 bg-muted px-1 text-[11px]', STATUS_BORDER[s.status])}
                  >
                    {s.startTime} {props.locationOf(s.locationId)?.name}
                  </p>
                ))}
                {dayShifts.length > MAX_CHIPS && (
                  <p className="text-[11px] text-muted-foreground">+{dayShifts.length - MAX_CHIPS} more</p>
                )}
              </div>
              {dayShifts.length > 0 && (
                <p className="mt-1 text-[11px] text-muted-foreground sm:hidden">{dayShifts.length}</p>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

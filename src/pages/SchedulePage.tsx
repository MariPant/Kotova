import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { addDays, addMonths, endOfWeek, format, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { NativeSelect } from '@/components/common/FormField'
import { PageHeader } from '@/components/common/PageHeader'
import { DayView, MonthView, WeekView } from '@/components/schedule/CalendarViews'
import { ShiftDetailsSheet } from '@/components/schedule/ShiftDetailsSheet'
import { ShiftFormDialog } from '@/components/schedule/ShiftFormDialog'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAppStore } from '@/store/useAppStore'
import { SHIFT_STATUSES, type DateKey } from '@/types'
import { formatDate, fromDateKey, toDateKey } from '@/utils/dateUtils'

type View = 'day' | 'week' | 'month'
const VIEWS: View[] = ['day', 'week', 'month']

/**
 * View, date and the open shift live in the URL (?view=week&date=2026-11-30&shift=sh-09),
 * so other pages can link directly to a day or a shift, and the browser back button works.
 */
export function SchedulePage() {
  const [params, setParams] = useSearchParams()
  const today = toDateKey(new Date())
  const view: View = VIEWS.includes(params.get('view') as View) ? (params.get('view') as View) : 'week'
  const date: DateKey = params.get('date') ?? today
  const openShiftId = params.get('shift')

  const updateParams = (changes: Record<string, string | null>) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) next.delete(key)
        else next.set(key, value)
      }
      return next
    })

  const shifts = useAppStore((s) => s.shifts)
  const employees = useAppStore((s) => s.employees)
  const locations = useAppStore((s) => s.locations)

  const [employeeFilter, setEmployeeFilter] = useState('all')
  const [locationFilter, setLocationFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)

  const filtered = useMemo(
    () =>
      shifts.filter(
        (s) =>
          (employeeFilter === 'all' ||
            (employeeFilter === 'unassigned' ? s.employeeId === null : s.employeeId === employeeFilter)) &&
          (locationFilter === 'all' || s.locationId === locationFilter) &&
          (statusFilter === 'all' || s.status === statusFilter),
      ),
    [shifts, employeeFilter, locationFilter, statusFilter],
  )

  const move = (direction: 1 | -1) => {
    const current = fromDateKey(date)
    const next =
      view === 'day'
        ? addDays(current, direction)
        : view === 'week'
          ? addDays(current, 7 * direction)
          : addMonths(current, direction)
    updateParams({ date: toDateKey(next) })
  }

  const title = (() => {
    const current = fromDateKey(date)
    if (view === 'day') return format(current, 'EEEE ') + formatDate(current)
    if (view === 'week') {
      const monday = startOfWeek(current, { weekStartsOn: 1 })
      return `Week ${format(monday, 'I')}: ${formatDate(monday)} – ${formatDate(endOfWeek(current, { weekStartsOn: 1 }))}`
    }
    return format(current, 'MMMM yyyy')
  })()

  const calendarProps = {
    shifts: filtered,
    today,
    employeeOf: (id: string | null) => employees.find((e) => e.id === id),
    locationOf: (id: string) => locations.find((l) => l.id === id),
    onOpenShift: (shift: { id: string }) => updateParams({ shift: shift.id }),
  }

  return (
    <>
      <PageHeader
        title="Schedule"
        description="Plan, assign and move shifts. Click a shift to see details, edit or reassign it."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus /> New shift
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 rounded-lg border bg-card p-3 lg:flex-row lg:items-center">
        <Tabs value={view} onValueChange={(v) => updateParams({ view: v })}>
          <TabsList>
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="month">Month</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon-sm" aria-label="Previous" onClick={() => move(-1)}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="sm" onClick={() => updateParams({ date: today })}>
            Today
          </Button>
          <Button variant="outline" size="icon-sm" aria-label="Next" onClick={() => move(1)}>
            <ChevronRight />
          </Button>
        </div>
        <h2 className="font-heading text-base font-bold text-primary lg:mr-auto">{title}</h2>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex">
          <NativeSelect
            aria-label="Filter by employee"
            className="lg:w-44"
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
          >
            <option value="all">All employees</option>
            <option value="unassigned">Unassigned</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.fullName}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label="Filter by location"
            className="lg:w-44"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
          >
            <option value="all">All locations</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label="Filter by status"
            className="lg:w-44"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            {SHIFT_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {view === 'day' && <DayView date={date} {...calendarProps} />}
      {view === 'week' && <WeekView date={date} {...calendarProps} />}
      {view === 'month' && (
        <MonthView date={date} onSelectDay={(day) => updateParams({ view: 'day', date: day })} {...calendarProps} />
      )}

      <ShiftDetailsSheet shiftId={openShiftId} onClose={() => updateParams({ shift: null })} />
      <ShiftFormDialog open={createOpen} onOpenChange={setCreateOpen} defaultDate={date} />
    </>
  )
}

import { useMemo, useState } from 'react'
import { Plus, Search, Users } from 'lucide-react'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { EmptyState } from '@/components/common/EmptyState'
import { NativeSelect } from '@/components/common/FormField'
import { PageHeader } from '@/components/common/PageHeader'
import { Chip, EmployeeStatusBadge } from '@/components/common/StatusBadge'
import { EmployeeDetailsSheet } from '@/components/employees/EmployeeDetailsSheet'
import { EmployeeFormDialog } from '@/components/employees/EmployeeFormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useNow } from '@/hooks/useNow'
import { cn } from '@/lib/utils'
import { getEmployeeStatus, getUpcomingAssignments, getWeeklyHours } from '@/services/employeeService'
import { useAppStore } from '@/store/useAppStore'
import { AREAS, EMPLOYEE_STATUSES } from '@/types'
import { formatDate, toDateKey } from '@/utils/dateUtils'
import { formatHours } from '@/utils/formatUtils'

export function EmployeesPage() {
  const now = useNow()
  const employees = useAppStore((s) => s.employees)
  const shifts = useAppStore((s) => s.shifts)
  const locations = useAppStore((s) => s.locations)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [areaFilter, setAreaFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  // Derived rows: status, weekly hours and next shift are computed from the data, not stored.
  const rows = useMemo(() => {
    const today = toDateKey(now)
    return employees
      .map((employee) => ({
        employee,
        status: getEmployeeStatus(employee, shifts, now),
        weekHours: getWeeklyHours(employee.id, shifts, today),
        nextShift: getUpcomingAssignments(employee.id, shifts, now)[0],
      }))
      .filter(({ employee, status }) => {
        const query = search.trim().toLowerCase()
        const matchesSearch =
          !query ||
          employee.fullName.toLowerCase().includes(query) ||
          employee.skills.some((s) => s.toLowerCase().includes(query))
        return (
          matchesSearch &&
          (statusFilter === 'all' || status === statusFilter) &&
          (areaFilter === 'all' || employee.homeArea === areaFilter)
        )
      })
      .sort((a, b) => a.employee.fullName.localeCompare(b.employee.fullName, 'fi'))
  }, [employees, shifts, now, search, statusFilter, areaFilter])

  return (
    <>
      <PageHeader
        title="Employees"
        description="Cleaners, their skills, certifications and availability."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus /> Add employee
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Search employees"
            placeholder="Search by name or skill"
            className="bg-card pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <NativeSelect
          aria-label="Filter by status"
          className="sm:w-44"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          {EMPLOYEE_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Filter by home area"
          className="sm:w-44"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
        >
          <option value="all">All areas</option>
          {AREAS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </NativeSelect>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Users} title="No employees found" description="Try a different search or filter." />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Skills</TableHead>
                <TableHead>This week</TableHead>
                <TableHead className="hidden lg:table-cell">Next shift</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ employee, status, weekHours, nextShift }) => {
                const load = Math.min(weekHours / employee.maxWeeklyHours, 1)
                const nextLocation = nextShift && locations.find((l) => l.id === nextShift.locationId)
                return (
                  <TableRow key={employee.id} className="cursor-pointer" onClick={() => setSelectedId(employee.id)}>
                    <TableCell>
                      <button
                        type="button"
                        className="flex items-center gap-3 text-left"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedId(employee.id)
                        }}
                      >
                        <EmployeeAvatar name={employee.fullName} />
                        <span>
                          <span className="block font-semibold text-primary">{employee.fullName}</span>
                          <span className="block text-xs text-muted-foreground">{employee.homeArea}</span>
                        </span>
                      </button>
                    </TableCell>
                    <TableCell>
                      <EmployeeStatusBadge status={status} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {employee.skills.slice(0, 3).map((s) => (
                          <Chip key={s}>{s}</Chip>
                        ))}
                        {employee.skills.length > 3 && <Chip>+{employee.skills.length - 3}</Chip>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm tabular-nums">
                        {formatHours(weekHours)}{' '}
                        <span className="text-muted-foreground">/ {formatHours(employee.maxWeeklyHours)}</span>
                      </p>
                      <div className="mt-1 h-1.5 w-24 rounded-full bg-muted" aria-hidden="true">
                        <div
                          className={cn('h-full rounded-full', load >= 0.9 ? 'bg-warning' : 'bg-secondary')}
                          style={{ width: `${load * 100}%` }}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-sm lg:table-cell">
                      {nextShift ? (
                        <>
                          <p className="font-medium">
                            {formatDate(nextShift.date)} {nextShift.startTime}
                          </p>
                          <p className="text-xs text-muted-foreground">{nextLocation?.name}</p>
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <EmployeeDetailsSheet employeeId={selectedId} onClose={() => setSelectedId(null)} />
      <EmployeeFormDialog open={addOpen} onOpenChange={setAddOpen} />
    </>
  )
}

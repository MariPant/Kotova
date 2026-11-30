import { format } from 'date-fns'
import { useMemo, useState } from 'react'
import {
  CalendarDays,
  History,
  MapPin,
  Search,
  Settings,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { FormField, NativeSelect } from '@/components/common/FormField'
import { PageHeader } from '@/components/common/PageHeader'
import { Chip } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DEFAULT_ACTIVITY_FILTERS,
  filterActivity,
  groupActivityByDay,
  type ActivityFilters,
} from '@/services/activityService'
import { useAppStore } from '@/store/useAppStore'
import { ACTIVITY_ACTIONS, type ActivityAction } from '@/types'
import { formatDate } from '@/utils/dateUtils'

const PAGE_SIZE = 50

/** Icon per kind of action, so the timeline can be scanned quickly. */
function iconFor(action: ActivityAction): LucideIcon {
  if (action.startsWith('Shift')) return CalendarDays
  if (action.startsWith('Location')) return MapPin
  if (action.startsWith('Incident') || action === 'Task Reassigned') return TriangleAlert
  if (action.startsWith('Employee')) return UserRound
  return Settings // Settings Updated, Demo Data Reset
}

export function ActivityLogPage() {
  const log = useAppStore((s) => s.activityLog)
  const employees = useAppStore((s) => s.employees)
  const locations = useAppStore((s) => s.locations)

  const [filters, setFilters] = useState<ActivityFilters>(DEFAULT_ACTIVITY_FILTERS)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const setFilter = <K extends keyof ActivityFilters>(key: K, value: ActivityFilters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }))
    setLimit(PAGE_SIZE)
  }

  const filtered = useMemo(() => filterActivity(log, filters), [log, filters])
  const groups = groupActivityByDay(filtered.slice(0, limit))
  const isFiltered = JSON.stringify(filters) !== JSON.stringify(DEFAULT_ACTIVITY_FILTERS)

  return (
    <>
      <PageHeader
        title="Activity Log"
        description="Audit history: who changed what and when. Entries are added automatically and cannot be edited."
      />

      <div className="mb-4 grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormField label="Search" htmlFor="log-search" className="lg:col-span-2">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="log-search"
              placeholder="Search descriptions"
              className="pl-9"
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
            />
          </div>
        </FormField>
        <FormField label="Action" htmlFor="log-action">
          <NativeSelect
            id="log-action"
            value={filters.action}
            onChange={(e) => setFilter('action', e.target.value as ActivityAction | 'all')}
          >
            <option value="all">All actions</option>
            {ACTIVITY_ACTIONS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Employee" htmlFor="log-employee">
          <NativeSelect
            id="log-employee"
            value={filters.employeeId}
            onChange={(e) => setFilter('employeeId', e.target.value)}
          >
            <option value="all">All employees</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.fullName}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Location" htmlFor="log-location">
          <NativeSelect
            id="log-location"
            value={filters.locationId}
            onChange={(e) => setFilter('locationId', e.target.value)}
          >
            <option value="all">All locations</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-1">
          <FormField label="From" htmlFor="log-from">
            <Input id="log-from" type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} />
          </FormField>
          <FormField label="To" htmlFor="log-to">
            <Input id="log-to" type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} />
          </FormField>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Showing {Math.min(limit, filtered.length)} of {filtered.length}
          {isFiltered ? ` (filtered from ${log.length})` : ''} entries
        </span>
        {isFiltered && (
          <Button variant="link" size="sm" className="h-auto px-0" onClick={() => setFilters(DEFAULT_ACTIVITY_FILTERS)}>
            Clear filters
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={History} title="No entries" description="No activity matches these filters." />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.day} aria-label={formatDate(group.day)}>
              <h2 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                {formatDate(group.day)}
              </h2>
              <ol className="divide-y rounded-lg border bg-card">
                {group.entries.map((entry) => {
                  const Icon = iconFor(entry.action)
                  const employee = employees.find((e) => e.id === entry.employeeId)
                  const location = locations.find((l) => l.id === entry.locationId)
                  return (
                    <li key={entry.id} className="flex gap-3 px-4 py-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary-soft">
                        <Icon aria-hidden="true" className="size-4 text-secondary" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-3">
                          <span className="text-sm font-semibold text-primary">{entry.action}</span>
                          <time dateTime={entry.timestamp} className="text-xs text-muted-foreground tabular-nums">
                            {format(new Date(entry.timestamp), 'HH:mm')}
                          </time>
                        </div>
                        <p className="text-sm text-foreground">{entry.description}</p>
                        {(employee || location) && (
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {employee && <Chip>{employee.fullName}</Chip>}
                            {location && <Chip>{location.name}</Chip>}
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
          {filtered.length > limit && (
            <div className="text-center">
              <Button variant="outline" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
                Show more
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

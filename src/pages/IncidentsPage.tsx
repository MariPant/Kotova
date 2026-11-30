import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ClipboardCheck, MapPin, Plus, Search, Sparkles, UserRound } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { NativeSelect } from '@/components/common/FormField'
import { PageHeader } from '@/components/common/PageHeader'
import { IncidentStatusBadge, PriorityBadge, UrgentBadge } from '@/components/common/StatusBadge'
import { IncidentDeadline } from '@/components/incidents/IncidentDeadline'
import { IncidentDetailsSheet } from '@/components/incidents/IncidentDetailsSheet'
import { IncidentFormDialog } from '@/components/incidents/IncidentFormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MANAGERS } from '@/data/demoContext'
import { useNow } from '@/hooks/useNow'
import { cn } from '@/lib/utils'
import {
  countIncidents,
  DEFAULT_INCIDENT_FILTERS,
  filterIncidents,
  getReplacementShift,
  INCIDENT_SORT_MODES,
  isOverdue,
  sortIncidents,
  type IncidentFilters,
  type IncidentSortMode,
  type IncidentStatusFilter,
} from '@/services/incidentService'
import { useAppStore } from '@/store/useAppStore'
import { INCIDENT_STATUSES, INCIDENT_TYPES, PRIORITIES, type Priority, type IncidentType } from '@/types'

const STATUS_FILTERS: { value: IncidentStatusFilter; label: string }[] = [
  { value: 'active', label: 'Active statuses' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'closed', label: 'Resolved + Cancelled' },
  ...INCIDENT_STATUSES.map((s) => ({ value: s, label: s })),
  { value: 'all', label: 'All statuses' },
]

export function IncidentsPage() {
  const now = useNow()
  const incidents = useAppStore((s) => s.incidents)
  const shifts = useAppStore((s) => s.shifts)
  const employees = useAppStore((s) => s.employees)
  const locations = useAppStore((s) => s.locations)

  const [filters, setFilters] = useState<IncidentFilters>(DEFAULT_INCIDENT_FILTERS)
  const [sortMode, setSortMode] = useState<IncidentSortMode>('Deadline')
  const [createOpen, setCreateOpen] = useState(false)
  // The open incident lives in the URL (?incident=inc-01), so the dashboard can link straight to it.
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = searchParams.get('incident')
  const select = (id: string | null) => setSearchParams(id ? { incident: id } : {}, { replace: true })

  const setFilter = <K extends keyof IncidentFilters>(key: K, value: IncidentFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }))

  const counts = countIncidents(incidents, now)
  const visible = useMemo(
    () => sortIncidents(filterIncidents(incidents, filters, now), sortMode),
    [incidents, filters, now, sortMode],
  )

  const summary: { label: string; value: number; filter: IncidentStatusFilter; attention?: boolean }[] = [
    { label: 'Open', value: counts.open, filter: 'Open' },
    { label: 'In progress', value: counts.inProgress, filter: 'In Progress' },
    { label: 'Overdue', value: counts.overdue, filter: 'overdue', attention: counts.overdue > 0 },
    { label: 'Resolved / cancelled', value: counts.closed, filter: 'closed' },
  ]

  return (
    <>
      <PageHeader
        title="Tasks & Incidents"
        description="Absences, urgent requests and deadlines that need a manager."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus /> New incident
          </Button>
        }
      />

      {/* Summary tiles double as quick filters. */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map((tile) => (
          <button
            key={tile.label}
            type="button"
            aria-pressed={filters.status === tile.filter}
            onClick={() => setFilter('status', tile.filter)}
            className={cn(
              'rounded-lg border bg-card p-3 text-left transition-colors hover:border-secondary/40',
              filters.status === tile.filter && 'border-secondary ring-1 ring-secondary',
              tile.attention && 'border-danger/40',
            )}
          >
            <p className="text-sm text-muted-foreground">{tile.label}</p>
            <p
              className={cn(
                'font-heading text-2xl font-extrabold tabular-nums',
                tile.attention ? 'text-danger-strong' : 'text-primary',
              )}
            >
              {tile.value}
            </p>
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
        <div className="relative sm:col-span-2 xl:col-span-2">
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Search incidents"
            placeholder="Search title or description"
            className="bg-card pl-9"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
        </div>
        <NativeSelect
          aria-label="Filter by status"

          value={filters.status}
          onChange={(e) => setFilter('status', e.target.value as IncidentStatusFilter)}
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Filter by priority"

          value={filters.priority}
          onChange={(e) => setFilter('priority', e.target.value as Priority | 'all')}
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Filter by type"

          value={filters.type}
          onChange={(e) => setFilter('type', e.target.value as IncidentType | 'all')}
        >
          <option value="all">All types</option>
          {INCIDENT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Filter by manager"

          value={filters.manager}
          onChange={(e) => setFilter('manager', e.target.value)}
        >
          <option value="all">All managers</option>
          {MANAGERS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Sort by"

          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as IncidentSortMode)}
        >
          {INCIDENT_SORT_MODES.map((m) => (
            <option key={m} value={m}>
              Sort: {m}
            </option>
          ))}
        </NativeSelect>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No incidents match"
          description="Nothing to act on with these filters. Try “All statuses”."
        />
      ) : (
        <ul aria-label="Incidents" className="space-y-2">
          {visible.map((incident) => {
            const overdue = isOverdue(incident, now)
            const replacementShift = getReplacementShift(incident, shifts)
            const location = locations.find((l) => l.id === incident.locationId)
            const employee = employees.find((e) => e.id === incident.employeeId)
            return (
              <li
                key={incident.id}
                className={cn(
                  'flex flex-col gap-3 rounded-lg border border-l-4 bg-card p-4 sm:flex-row sm:items-center',
                  overdue ? 'border-l-danger bg-danger/5' : 'border-l-transparent',
                )}
              >
                <button type="button" onClick={() => select(incident.id)} className="min-w-0 flex-1 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground hover:underline">{incident.title}</span>
                    {overdue && <UrgentBadge label="Overdue" />}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{incident.type}</span>
                    {location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin aria-hidden="true" className="size-3.5" />
                        {location.name}
                      </span>
                    )}
                    {employee && (
                      <span className="inline-flex items-center gap-1">
                        <UserRound aria-hidden="true" className="size-3.5" />
                        {employee.fullName}
                      </span>
                    )}
                    <IncidentDeadline incident={incident} now={now} />
                    <span>Manager: {incident.assignedManager}</span>
                  </div>
                </button>
                <div className="flex shrink-0 items-center gap-2">
                  <PriorityBadge priority={incident.priority} />
                  <IncidentStatusBadge status={incident.status} />
                  {replacementShift && (
                    <Button size="sm" asChild>
                      <Link to={`/replacement/${replacementShift.id}`}>
                        <Sparkles /> Start Smart Replacement
                      </Link>
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <IncidentDetailsSheet incidentId={selectedId} onClose={() => select(null)} />
      <IncidentFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  )
}

import { useMemo, useState } from 'react'
import { CalendarClock, MapPin, Plus, Search, UserRound } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { NativeSelect } from '@/components/common/FormField'
import { PageHeader } from '@/components/common/PageHeader'
import { Chip, PriorityBadge } from '@/components/common/StatusBadge'
import { LocationDetailsSheet } from '@/components/locations/LocationDetailsSheet'
import { LocationFormDialog } from '@/components/locations/LocationFormDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useNow } from '@/hooks/useNow'
import { byDateTime } from '@/services/employeeService'
import { useAppStore } from '@/store/useAppStore'
import { AREAS, CLEANING_TYPES } from '@/types'
import { combineDateTime, formatDate } from '@/utils/dateUtils'

export function LocationsPage() {
  const now = useNow()
  const locations = useAppStore((s) => s.locations)
  const shifts = useAppStore((s) => s.shifts)
  const employees = useAppStore((s) => s.employees)

  const [search, setSearch] = useState('')
  const [areaFilter, setAreaFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  const cards = useMemo(() => {
    const query = search.trim().toLowerCase()
    return locations
      .filter(
        (l) =>
          (!query || `${l.name} ${l.customerName} ${l.address}`.toLowerCase().includes(query)) &&
          (areaFilter === 'all' || l.area === areaFilter) &&
          (typeFilter === 'all' || l.cleaningType === typeFilter),
      )
      .map((location) => ({
        location,
        nextVisit: shifts
          .filter(
            (s) => s.locationId === location.id && s.status !== 'Completed' && combineDateTime(s.date, s.endTime) > now,
          )
          .sort(byDateTime)[0],
        regular: employees.find((e) => e.id === location.regularCleanerId),
      }))
  }, [locations, shifts, employees, now, search, areaFilter, typeFilter])

  return (
    <>
      <PageHeader
        title="Locations"
        description="Customers, cleaning sites and their regular cleaners."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus /> Add location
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
            aria-label="Search locations"
            placeholder="Search by customer, site or address"
            className="bg-card pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <NativeSelect
          aria-label="Filter by area"
          className="sm:w-44"
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
        >
          <option value="all">All areas</option>
          {AREAS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Filter by cleaning type"
          className="sm:w-52"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="all">All cleaning types</option>
          {CLEANING_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </NativeSelect>
      </div>

      {cards.length === 0 ? (
        <EmptyState icon={MapPin} title="No locations found" description="Try a different search or filter." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map(({ location, nextVisit, regular }) => (
            <button
              key={location.id}
              type="button"
              onClick={() => setSelectedId(location.id)}
              className="flex flex-col rounded-lg border bg-card p-4 text-left transition-colors hover:border-secondary/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-heading text-base font-bold text-primary">{location.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{location.customerName}</p>
                </div>
                <PriorityBadge priority={location.priority} />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="truncate">{location.address}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Chip>{location.cleaningType}</Chip>
                {location.recurring && <Chip className="bg-secondary-soft text-secondary">Recurring</Chip>}
              </div>
              <div className="mt-4 space-y-1.5 border-t pt-3 text-sm">
                <p className="flex items-center gap-2">
                  <UserRound aria-hidden="true" className="size-4 text-secondary" />
                  {regular ? regular.fullName : <span className="text-muted-foreground">No regular cleaner</span>}
                </p>
                <p className="flex items-center gap-2">
                  <CalendarClock aria-hidden="true" className="size-4 text-secondary" />
                  {nextVisit ? (
                    `${formatDate(nextVisit.date)} ${nextVisit.startTime}`
                  ) : (
                    <span className="text-muted-foreground">No upcoming visits</span>
                  )}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      <LocationDetailsSheet locationId={selectedId} onClose={() => setSelectedId(null)} />
      <LocationFormDialog open={addOpen} onOpenChange={setAddOpen} />
    </>
  )
}

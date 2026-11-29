import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { ShiftRow } from '@/components/common/ShiftRow'
import { Chip, PriorityBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useNow } from '@/hooks/useNow'
import { byDateTime } from '@/services/employeeService'
import { useAppStore } from '@/store/useAppStore'
import type { Location } from '@/types'
import { combineDateTime } from '@/utils/dateUtils'
import { plural } from '@/utils/formatUtils'
import { LocationFormDialog } from './LocationFormDialog'

interface LocationDetailsSheetProps {
  locationId: string | null
  onClose: () => void
}

export function LocationDetailsSheet({ locationId, onClose }: LocationDetailsSheetProps) {
  const location = useAppStore((s) => s.locations.find((l) => l.id === locationId))
  return (
    <Sheet open={location !== undefined} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto bg-card sm:max-w-xl">
        {location && <LocationDetails location={location} onDeleted={onClose} />}
      </SheetContent>
    </Sheet>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

function LocationDetails({ location, onDeleted }: { location: Location; onDeleted: () => void }) {
  const now = useNow()
  const shifts = useAppStore((s) => s.shifts)
  const employees = useAppStore((s) => s.employees)
  const deleteLocation = useAppStore((s) => s.deleteLocation)
  const [editOpen, setEditOpen] = useState(false)

  const employeeOf = (id: string | null) => employees.find((e) => e.id === id)
  const regular = employeeOf(location.regularCleanerId)
  const atLocation = shifts.filter((s) => s.locationId === location.id)
  const upcoming = atLocation
    .filter((s) => s.status !== 'Completed' && combineDateTime(s.date, s.endTime) > now)
    .sort(byDateTime)

  // Who has cleaned here before (customer familiarity), most visits first.
  const visitCounts = new Map<string, number>()
  for (const s of atLocation) {
    if (s.status === 'Completed' && s.employeeId)
      visitCounts.set(s.employeeId, (visitCounts.get(s.employeeId) ?? 0) + 1)
  }
  const familiar = [...visitCounts.entries()].sort((a, b) => b[1] - a[1])
  const assignedUpcoming = [...new Set(upcoming.map((s) => s.employeeId).filter((id): id is string => id !== null))]

  const handleDelete = () => {
    const result = deleteLocation(location.id)
    if (result.ok) {
      toast.success(`${location.name} deleted`)
      onDeleted()
    } else {
      toast.error('Location cannot be deleted', { description: result.errors.join(' ') })
    }
  }

  return (
    <>
      <SheetHeader className="border-b pb-4">
        <SheetTitle className="text-xl text-primary">{location.name}</SheetTitle>
        <SheetDescription>
          {location.customerName} · {location.address}
        </SheetDescription>
        <div className="mt-2 flex flex-wrap gap-2">
          <PriorityBadge priority={location.priority} />
          <Chip>{location.cleaningType}</Chip>
          {location.recurring && <Chip>Recurring</Chip>}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil /> Edit
          </Button>
          <ConfirmDialog
            trigger={
              <Button size="sm" variant="outline" className="text-danger-strong">
                <Trash2 /> Delete
              </Button>
            }
            title={`Delete ${location.name}?`}
            description={
              upcoming.length > 0
                ? `This location has ${plural(upcoming.length, 'upcoming shift')}. Delete or move them first — deletion will be blocked.`
                : 'The location and its completed visit history will be removed. This cannot be undone.'
            }
            confirmLabel="Delete location"
            destructive
            onConfirm={handleDelete}
          />
        </div>
      </SheetHeader>

      <div className="space-y-6 px-4 pb-8">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-md bg-muted p-3">
            <dt className="text-xs text-muted-foreground">Usual duration</dt>
            <dd className="font-semibold">{location.cleaningDurationMinutes} min</dd>
          </div>
          <div className="rounded-md bg-muted p-3">
            <dt className="text-xs text-muted-foreground">Preferred start</dt>
            <dd className="font-semibold">{location.preferredStartTime}</dd>
          </div>
        </dl>

        <Section title="Regular cleaner">
          {regular ? (
            <div className="flex items-center gap-3 rounded-md border px-3 py-2">
              <EmployeeAvatar name={regular.fullName} size="sm" />
              <span className="text-sm font-semibold">{regular.fullName}</span>
              <Chip className="ml-auto bg-secondary-soft text-secondary">Regular Cleaner</Chip>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No regular cleaner (one-off customer).</p>
          )}
        </Section>

        <Section title="Required skills & certifications">
          <div className="flex flex-wrap gap-1.5">
            {location.requiredSkills.map((s) => (
              <Chip key={s}>{s}</Chip>
            ))}
            {location.requiredCertifications.map((c) => (
              <Chip key={c} className="bg-secondary-soft text-secondary">
                {c}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title="Special instructions">
          <p className="text-sm">{location.specialInstructions || '—'}</p>
        </Section>

        <Section title="Assigned employees (upcoming)">
          {assignedUpcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody assigned yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {assignedUpcoming.map((id) => (
                <Chip key={id}>{employeeOf(id)?.fullName}</Chip>
              ))}
            </div>
          )}
        </Section>

        <Section title="Cleaners familiar with this customer">
          {familiar.length === 0 ? (
            <p className="text-sm text-muted-foreground">No completed visits yet.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {familiar.map(([id, count]) => (
                <li key={id} className="flex justify-between">
                  <span>{employeeOf(id)?.fullName ?? 'Former employee'}</span>
                  <span className="text-muted-foreground">{plural(count, 'visit')}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Upcoming cleaning visits">
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming visits.</p>
          ) : (
            <div className="space-y-2">
              {upcoming.map((s) => (
                <ShiftRow key={s.id} shift={s} location={location} employee={employeeOf(s.employeeId)} />
              ))}
            </div>
          )}
        </Section>
      </div>

      <LocationFormDialog open={editOpen} onOpenChange={setEditOpen} location={location} />
    </>
  )
}

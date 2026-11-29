import { useState } from 'react'
import { Link } from 'react-router'
import { Car, Pencil, Sparkles, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { Chip, PriorityBadge, ShiftStatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { countVisitsAtLocation, findAbsenceOn, shiftHours } from '@/services/employeeService'
import { estimateTravel, getTravelOrigin } from '@/services/geographicService'
import { useAppStore } from '@/store/useAppStore'
import type { Shift } from '@/types'
import { formatDate } from '@/utils/dateUtils'
import { formatCurrency, formatHours, formatKm, plural } from '@/utils/formatUtils'
import { ShiftFormDialog } from './ShiftFormDialog'

interface ShiftDetailsSheetProps {
  shiftId: string | null
  onClose: () => void
}

export function ShiftDetailsSheet({ shiftId, onClose }: ShiftDetailsSheetProps) {
  const shift = useAppStore((s) => s.shifts.find((x) => x.id === shiftId))
  return (
    <Sheet open={shift !== undefined} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto bg-card sm:max-w-lg">
        {shift && <ShiftDetails shift={shift} onDeleted={onClose} />}
      </SheetContent>
    </Sheet>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

function ShiftDetails({ shift, onDeleted }: { shift: Shift; onDeleted: () => void }) {
  const location = useAppStore((s) => s.locations.find((l) => l.id === shift.locationId))
  const employee = useAppStore((s) => s.employees.find((e) => e.id === shift.employeeId))
  const shifts = useAppStore((s) => s.shifts)
  const locations = useAppStore((s) => s.locations)
  const settings = useAppStore((s) => s.settings)
  const deleteShift = useAppStore((s) => s.deleteShift)
  const [editOpen, setEditOpen] = useState(false)

  const absence = employee ? findAbsenceOn(employee, shift.date) : undefined
  const needsReplacement = shift.status === 'Needs Replacement' || absence !== undefined
  const visits = employee ? countVisitsAtLocation(employee.id, shift.locationId, shifts) : 0

  // Customer continuity indicator (Kotova's familiar-cleaner principle).
  const familiarity = !employee
    ? null
    : location?.regularCleanerId === employee.id
      ? 'Regular Cleaner'
      : visits > 0
        ? 'Previous Cleaner'
        : 'New to this customer'

  // No travel estimate while the shift waits for a replacement: the absent employee will not travel.
  const origin = employee && location && !needsReplacement ? getTravelOrigin(employee, shift, shifts, locations) : null
  const travel = origin && location ? estimateTravel(origin.coordinates, location.coordinates, settings) : null

  return (
    <>
      <SheetHeader className="border-b pb-4">
        <SheetTitle className="text-xl text-primary">{location?.name ?? 'Unknown location'}</SheetTitle>
        <SheetDescription>
          {location?.customerName} · {location?.address}
        </SheetDescription>
        <div className="mt-2 flex flex-wrap gap-2">
          <ShiftStatusBadge status={shift.status} />
          <PriorityBadge priority={shift.priority} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {needsReplacement && (
            <Button size="sm" asChild>
              <Link to={`/replacement/${shift.id}`}>
                <Sparkles /> Find replacement
              </Link>
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil /> Edit / reassign
          </Button>
          <ConfirmDialog
            trigger={
              <Button size="sm" variant="outline" className="text-danger-strong">
                <Trash2 /> Delete
              </Button>
            }
            title="Delete this shift?"
            description={`${location?.name ?? 'Shift'} on ${formatDate(shift.date)} ${shift.startTime}–${shift.endTime} will be removed.`}
            confirmLabel="Delete shift"
            destructive
            onConfirm={() => {
              deleteShift(shift.id)
              toast.success('Shift deleted')
              onDeleted()
            }}
          />
        </div>
      </SheetHeader>

      <div className="space-y-6 px-4 pb-8">
        <dl>
          <Row label="Date">{formatDate(shift.date)}</Row>
          <Row label="Time">
            {shift.startTime}–{shift.endTime}
          </Row>
          <Row label="Duration">{formatHours(shiftHours(shift))}</Row>
          <Row label="Cleaning type">{location?.cleaningType}</Row>
        </dl>

        <section className="space-y-2">
          <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">Employee</h3>
          {employee ? (
            <div className="rounded-md border p-3">
              <div className="flex items-center gap-3">
                <EmployeeAvatar name={employee.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{employee.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {visits > 0
                      ? `${plural(visits, 'previous visit')} at this customer`
                      : 'No previous visits at this customer'}
                  </p>
                </div>
                {familiarity && <Chip className="bg-secondary-soft text-secondary">{familiarity}</Chip>}
              </div>
              {absence && (
                <p className="mt-3 rounded bg-danger/10 px-2 py-1.5 text-sm font-medium text-danger-strong">
                  {employee.fullName} is absent: {absence.type} {formatDate(absence.from)}–{formatDate(absence.to)}.
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm font-semibold text-danger-strong">Unassigned — choose an employee via Edit.</p>
          )}
        </section>

        {travel && origin && (
          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-muted-foreground uppercase">
              <Car aria-hidden="true" className="size-3.5" /> Estimated travel
            </h3>
            <dl className="rounded-md border px-3">
              <Row label="From">{origin.label}</Row>
              <Row label="Straight-line distance">{formatKm(travel.straightLineKm)}</Row>
              <Row label="Estimated road distance">{formatKm(travel.estimatedRoadKm)}</Row>
              <Row label="Estimated travel time">{travel.estimatedMinutes} min</Row>
              <Row label="Estimated travel cost">{formatCurrency(travel.estimatedCost, settings.currency)}</Row>
            </dl>
            <p className="text-xs text-muted-foreground">
              Estimate = straight-line distance × {settings.roadDistanceMultiplier} (not an actual road route).
            </p>
          </section>
        )}

        <section className="space-y-2">
          <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">Requirements</h3>
          <div className="flex flex-wrap gap-1.5">
            {shift.requiredSkills.map((s) => (
              <Chip key={s}>{s}</Chip>
            ))}
            {shift.requiredCertifications.map((c) => (
              <Chip key={c} className="bg-secondary-soft text-secondary">
                {c}
              </Chip>
            ))}
          </div>
        </section>

        {(shift.notes || location?.specialInstructions) && (
          <section className="space-y-2">
            <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">Notes & instructions</h3>
            {shift.notes && <p className="text-sm">{shift.notes}</p>}
            {location?.specialInstructions && (
              <p className="text-sm text-muted-foreground">{location.specialInstructions}</p>
            )}
          </section>
        )}
      </div>

      <ShiftFormDialog open={editOpen} onOpenChange={setEditOpen} shift={shift} />
    </>
  )
}

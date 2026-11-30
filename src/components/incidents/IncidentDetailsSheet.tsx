import { useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle2, Pencil, PlayCircle, RotateCcw, Sparkles, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { NativeSelect } from '@/components/common/FormField'
import { ShiftRow } from '@/components/common/ShiftRow'
import { Chip, IncidentStatusBadge, PriorityBadge, UrgentBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { MANAGERS } from '@/data/demoContext'
import { useNow } from '@/hooks/useNow'
import { getReplacementShift, isActiveIncident, isOverdue } from '@/services/incidentService'
import { useAppStore } from '@/store/useAppStore'
import type { Incident, IncidentStatus } from '@/types'
import { formatDateTime } from '@/utils/dateUtils'
import { IncidentDeadline } from './IncidentDeadline'
import { IncidentFormDialog } from './IncidentFormDialog'

interface IncidentDetailsSheetProps {
  incidentId: string | null
  onClose: () => void
}

export function IncidentDetailsSheet({ incidentId, onClose }: IncidentDetailsSheetProps) {
  const incident = useAppStore((s) => s.incidents.find((i) => i.id === incidentId))
  return (
    <Sheet open={incident !== undefined} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto bg-card sm:max-w-xl">
        {incident && <IncidentDetails incident={incident} />}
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

function IncidentDetails({ incident }: { incident: Incident }) {
  const now = useNow()
  const shifts = useAppStore((s) => s.shifts)
  const employees = useAppStore((s) => s.employees)
  const locations = useAppStore((s) => s.locations)
  const updateIncident = useAppStore((s) => s.updateIncident)
  const [editOpen, setEditOpen] = useState(false)

  const employee = employees.find((e) => e.id === incident.employeeId)
  const location = locations.find((l) => l.id === incident.locationId)
  const shift = shifts.find((s) => s.id === incident.shiftId)
  const replacementShift = getReplacementShift(incident, shifts)
  const active = isActiveIncident(incident)

  // All quick actions go through the same store action as the edit form -> same Activity Log rules.
  const { id: _id, createdAt: _createdAt, ...current } = incident
  const setStatus = (status: IncidentStatus) => {
    updateIncident(incident.id, { ...current, status })
    toast.success(`Incident marked as ${status}`)
  }
  const reassign = (assignedManager: string) => {
    updateIncident(incident.id, { ...current, assignedManager })
    toast.success(`Incident reassigned to ${assignedManager}`)
  }

  return (
    <>
      <SheetHeader className="border-b pb-4">
        <SheetTitle className="pr-6 text-xl text-primary">{incident.title}</SheetTitle>
        <SheetDescription>
          {incident.type} · created {formatDateTime(incident.createdAt)}
        </SheetDescription>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <IncidentStatusBadge status={incident.status} />
          <PriorityBadge priority={incident.priority} />
          {isOverdue(incident, now) && <UrgentBadge label="Overdue" />}
        </div>
        <IncidentDeadline incident={incident} now={now} className="mt-1 text-sm" />

        <div className="mt-4 flex flex-wrap gap-2">
          {replacementShift && (
            <Button size="sm" asChild>
              <Link to={`/replacement/${replacementShift.id}`}>
                <Sparkles /> Start Smart Replacement
              </Link>
            </Button>
          )}
          {incident.status === 'Open' && (
            <Button size="sm" variant="outline" onClick={() => setStatus('In Progress')}>
              <PlayCircle /> Start working
            </Button>
          )}
          {active && (
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="outline" className="text-success-strong">
                  <CheckCircle2 /> Resolve
                </Button>
              }
              title="Resolve this incident?"
              description={
                replacementShift
                  ? 'The related shift still has no cleaner. Resolving the incident does not assign anyone — use Smart Replacement for that.'
                  : 'The incident will be closed and moved to the history.'
              }
              confirmLabel="Resolve"
              onConfirm={() => setStatus('Resolved')}
            />
          )}
          {active && (
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="outline" className="text-danger-strong">
                  <XCircle /> Cancel incident
                </Button>
              }
              title="Cancel this incident?"
              description="Use this when the incident is no longer relevant. It stays in the history and can be reopened."
              confirmLabel="Cancel incident"
              destructive
              onConfirm={() => setStatus('Cancelled')}
            />
          )}
          {!active && (
            <Button size="sm" variant="outline" onClick={() => setStatus('Open')}>
              <RotateCcw /> Reopen
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil /> Edit
          </Button>
        </div>
      </SheetHeader>

      <div className="space-y-6 px-4 pb-8">
        <Section title="Description">
          <p className="text-sm whitespace-pre-line">{incident.description || '—'}</p>
        </Section>

        <Section title="Assigned manager">
          <div className="flex items-center gap-3">
            <Label htmlFor="reassign" className="sr-only">
              Reassign to
            </Label>
            <NativeSelect
              id="reassign"
              className="sm:w-60"
              value={incident.assignedManager}
              onChange={(e) => reassign(e.target.value)}
            >
              {MANAGERS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </NativeSelect>
            <span className="text-xs text-muted-foreground">Changing it reassigns the task.</span>
          </div>
        </Section>

        <Section title="Related">
          <div className="flex flex-wrap gap-2">
            {location ? <Chip>{location.name}</Chip> : null}
            {employee ? <Chip>{employee.fullName}</Chip> : null}
            {!location && !employee && <p className="text-sm text-muted-foreground">No location or employee linked.</p>}
          </div>
          {shift && (
            <ShiftRow shift={shift} location={location} employee={employees.find((e) => e.id === shift.employeeId)} />
          )}
        </Section>
      </div>

      <IncidentFormDialog open={editOpen} onOpenChange={setEditOpen} incident={incident} />
    </>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { FormField, NativeSelect } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { MANAGERS } from '@/data/demoContext'
import { byDateTime } from '@/services/employeeService'
import { describeShift } from '@/services/incidentService'
import { useAppStore } from '@/store/useAppStore'
import { INCIDENT_STATUSES, INCIDENT_TYPES, PRIORITIES, type Incident } from '@/types'
import {
  fromIncidentFormValues,
  incidentFormSchema,
  toIncidentFormValues,
  type IncidentFormValues,
} from './incidentFormSchema'

interface IncidentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  incident?: Incident
}

export function IncidentFormDialog({ open, onOpenChange, incident }: IncidentFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-primary">{incident ? 'Edit incident' : 'New incident'}</DialogTitle>
          <DialogDescription>
            Tasks and problems that need a manager: absences, urgent requests, conflicts.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so the form always starts from fresh values. */}
        {open && <IncidentForm incident={incident} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function IncidentForm({ incident, onDone }: { incident?: Incident; onDone: () => void }) {
  const employees = useAppStore((s) => s.employees)
  const locations = useAppStore((s) => s.locations)
  const shifts = useAppStore((s) => s.shifts)
  const createIncident = useAppStore((s) => s.createIncident)
  const updateIncident = useAppStore((s) => s.updateIncident)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentFormSchema),
    defaultValues: toIncidentFormValues(incident, new Date()),
  })

  // Only shifts of the chosen location can be linked.
  const locationId = useWatch({ control, name: 'locationId' })
  const locationShifts = shifts.filter((s) => s.locationId === locationId && s.status !== 'Completed').sort(byDateTime)
  const location = locations.find((l) => l.id === locationId)

  const onSubmit = (values: IncidentFormValues) => {
    const input = fromIncidentFormValues(values)
    // A shift from another location must not stay linked after the location changed.
    if (input.shiftId && !locationShifts.some((s) => s.id === input.shiftId)) input.shiftId = null
    if (incident) {
      updateIncident(incident.id, input)
      toast.success('Incident updated')
    } else {
      createIncident(input)
      toast.success('Incident created')
    }
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <FormField label="Title" htmlFor="title" error={errors.title?.message}>
        <Input id="title" {...register('title')} />
      </FormField>
      <FormField label="Description" htmlFor="description">
        <Textarea id="description" rows={3} {...register('description')} />
      </FormField>

      <section className="grid gap-4 sm:grid-cols-3">
        <FormField label="Type" htmlFor="type">
          <NativeSelect id="type" {...register('type')}>
            {INCIDENT_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Priority" htmlFor="priority">
          <NativeSelect id="priority" {...register('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Status" htmlFor="status">
          <NativeSelect id="status" {...register('status')}>
            {INCIDENT_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Assigned manager" htmlFor="assignedManager" error={errors.assignedManager?.message}>
          <NativeSelect id="assignedManager" {...register('assignedManager')}>
            {MANAGERS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Deadline date" htmlFor="deadlineDate" error={errors.deadlineDate?.message}>
          <Input id="deadlineDate" type="date" {...register('deadlineDate')} />
        </FormField>
        <FormField label="Deadline time" htmlFor="deadlineTime" error={errors.deadlineTime?.message}>
          <Input id="deadlineTime" type="time" {...register('deadlineTime')} />
        </FormField>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <FormField label="Location" htmlFor="locationId">
          <NativeSelect id="locationId" {...register('locationId')}>
            <option value="">— None —</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Related shift" htmlFor="shiftId" hint={locationId ? undefined : 'Choose a location first.'}>
          <NativeSelect id="shiftId" disabled={!locationId} {...register('shiftId')}>
            <option value="">— None —</option>
            {locationShifts.map((s) => (
              <option key={s.id} value={s.id}>
                {describeShift(s, location).replace(`${location?.name}, `, '')}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Employee" htmlFor="employeeId">
          <NativeSelect id="employeeId" {...register('employeeId')}>
            <option value="">— None —</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.fullName}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </section>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{incident ? 'Save changes' : 'Create incident'}</Button>
      </DialogFooter>
    </form>
  )
}

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, XCircle } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { CheckboxGroup, FormField, NativeSelect } from '@/components/common/FormField'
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
import { shiftDefaultsFromLocation } from '@/services/locationService'
import { validateAssignment, validateShift } from '@/services/schedulingService'
import { useAppStore } from '@/store/useAppStore'
import { CERTIFICATIONS, PRIORITIES, SHIFT_STATUSES, SKILLS, type Shift } from '@/types'
import { durationHours } from '@/utils/dateUtils'
import { formatHours } from '@/utils/formatUtils'
import { shiftFormSchema, toShiftDraft, toShiftFormValues, type ShiftFormValues } from './shiftFormSchema'

interface ShiftFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Edit this shift; undefined = create a new one. */
  shift?: Shift
  /** Pre-filled date for new shifts (e.g. the day selected in the calendar). */
  defaultDate?: string
}

export function ShiftFormDialog({ open, onOpenChange, shift, defaultDate }: ShiftFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-primary">{shift ? 'Edit shift' : 'New shift'}</DialogTitle>
          <DialogDescription>
            The assignment is checked live: availability, skills, certifications, overlaps, travel time and weekly
            hours.
          </DialogDescription>
        </DialogHeader>
        <ShiftForm shift={shift} defaultDate={defaultDate} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function ShiftForm({ shift, defaultDate, onDone }: { shift?: Shift; defaultDate?: string; onDone: () => void }) {
  const employees = useAppStore((s) => s.employees)
  const locations = useAppStore((s) => s.locations)
  const shifts = useAppStore((s) => s.shifts)
  const settings = useAppStore((s) => s.settings)
  const createShift = useAppStore((s) => s.createShift)
  const updateShift = useAppStore((s) => s.updateShift)
  const [saveErrors, setSaveErrors] = useState<string[]>([])

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftFormSchema),
    defaultValues: toShiftFormValues(shift, shift ? {} : { date: defaultDate ?? '' }),
  })

  // Re-render on every change so the assignment check below is always current.
  const values = useWatch({ control }) as ShiftFormValues
  const ctx = { employees, locations, shifts, settings }
  const draft = toShiftDraft(values, shift?.id)
  const ready = Boolean(values.locationId && values.date && values.startTime && values.endTime)
  const issues = ready ? validateShift(draft, ctx) : []
  const selectedEmployee = employees.find((e) => e.id === values.employeeId)

  // Show next to every employee in the dropdown whether they fit this shift.
  // (12 employees × a few checks is cheap, so this is simply recalculated on every render.)
  const employeeOptions = employees
    .filter((e) => e.active || e.id === shift?.employeeId)
    .map((e) => ({ employee: e, issueCount: ready ? validateAssignment(draft, e, ctx).length : 0 }))
    .sort((a, b) => a.issueCount - b.issueCount || a.employee.fullName.localeCompare(b.employee.fullName))

  const onLocationChange = (locationId: string) => {
    setValue('locationId', locationId, { shouldValidate: true })
    const location = locations.find((l) => l.id === locationId)
    if (!location) return
    // New shift: take the location's usual time, priority and requirements.
    // Existing shift: only update requirements (keep the planned time).
    const defaults = shiftDefaultsFromLocation(location)
    if (!shift) {
      setValue('startTime', defaults.startTime)
      setValue('endTime', defaults.endTime)
      setValue('priority', defaults.priority)
    }
    setValue('requiredSkills', defaults.requiredSkills)
    setValue('requiredCertifications', defaults.requiredCertifications)
  }

  const onSubmit = (formValues: ShiftFormValues) => {
    const result = shift
      ? updateShift(shift.id, toShiftDraft(formValues, shift.id))
      : createShift(toShiftDraft(formValues))
    if (!result.ok) {
      setSaveErrors(result.errors)
      return
    }
    toast.success(shift ? 'Shift updated' : 'Shift created')
    onDone()
  }

  const hours = ready && !errors.endTime ? durationHours(values.startTime, values.endTime) : null

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 md:grid-cols-[1fr_17rem]" noValidate>
      <div className="space-y-4">
        <FormField label="Location" htmlFor="locationId" error={errors.locationId?.message}>
          <NativeSelect id="locationId" value={values.locationId} onChange={(e) => onLocationChange(e.target.value)}>
            <option value="">— Choose location —</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({l.customerName})
              </option>
            ))}
          </NativeSelect>
        </FormField>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Date" htmlFor="date" error={errors.date?.message}>
            <Input id="date" type="date" {...register('date')} />
          </FormField>
          <FormField label="Start" htmlFor="startTime" error={errors.startTime?.message}>
            <Input id="startTime" type="time" {...register('startTime')} />
          </FormField>
          <FormField
            label="End"
            htmlFor="endTime"
            error={errors.endTime?.message}
            hint={hours !== null ? `Duration ${formatHours(hours)}` : undefined}
          >
            <Input id="endTime" type="time" {...register('endTime')} />
          </FormField>
        </div>

        <FormField label="Employee" htmlFor="employeeId" hint="Sorted by fit: employees without issues first.">
          <NativeSelect id="employeeId" {...register('employeeId')}>
            <option value="">— Unassigned (Open) —</option>
            {employeeOptions.map(({ employee, issueCount }) => (
              <option key={employee.id} value={employee.id}>
                {issueCount === 0 ? '✓' : '✕'} {employee.fullName}
                {issueCount > 0 ? ` — ${issueCount} issue${issueCount > 1 ? 's' : ''}` : ''}
              </option>
            ))}
          </NativeSelect>
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Priority" htmlFor="priority">
            <NativeSelect id="priority" {...register('priority')}>
              {PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Status" htmlFor="status" hint="Unassigned shifts are always Open.">
            <NativeSelect id="status" {...register('status')}>
              {SHIFT_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </NativeSelect>
          </FormField>
        </div>

        <FormField label="Required skills">
          <Controller
            control={control}
            name="requiredSkills"
            render={({ field }) => (
              <CheckboxGroup idPrefix="shift-skill" options={SKILLS} value={field.value} onChange={field.onChange} />
            )}
          />
        </FormField>
        <FormField label="Required certifications">
          <Controller
            control={control}
            name="requiredCertifications"
            render={({ field }) => (
              <CheckboxGroup
                idPrefix="shift-cert"
                options={CERTIFICATIONS}
                value={field.value}
                onChange={field.onChange}
                columns={1}
              />
            )}
          />
        </FormField>
        <FormField label="Notes" htmlFor="notes">
          <Textarea id="notes" rows={2} {...register('notes')} />
        </FormField>
      </div>

      {/* Live assignment check */}
      <aside aria-live="polite" className="h-fit space-y-3 rounded-lg border bg-muted/60 p-4 md:sticky md:top-0">
        <h3 className="text-sm font-bold text-primary">Assignment check</h3>
        {!ready ? (
          <p className="text-sm text-muted-foreground">Choose a location, date and time.</p>
        ) : !values.employeeId ? (
          <p className="text-sm text-muted-foreground">No employee selected — the shift will be saved as Open.</p>
        ) : values.status === 'Needs Replacement' ? (
          <p className="text-sm text-muted-foreground">
            Waiting for a replacement — assignment checks run when a new employee is chosen.
          </p>
        ) : issues.length === 0 ? (
          <p className="flex items-start gap-2 text-sm font-medium text-success-strong">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {selectedEmployee?.fullName} can work this shift.
          </p>
        ) : (
          <ul className="space-y-2">
            {issues.map((issue) => (
              <li key={issue.code + issue.message} className="flex items-start gap-2 text-sm text-danger-strong">
                <XCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {issue.message}
              </li>
            ))}
          </ul>
        )}
        {saveErrors.length > 0 && (
          <p role="alert" className="text-sm font-medium text-danger-strong">
            Not saved: {saveErrors.join(' ')}
          </p>
        )}
      </aside>

      <DialogFooter className="md:col-span-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={ready && issues.length > 0}>
          {shift ? 'Save changes' : 'Create shift'}
        </Button>
      </DialogFooter>
    </form>
  )
}

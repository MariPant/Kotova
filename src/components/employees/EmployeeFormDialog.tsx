import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { CheckboxGroup, FormField, NativeSelect } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { AREA_CENTERS } from '@/data/areas'
import { useAppStore } from '@/store/useAppStore'
import { AREAS, CERTIFICATIONS, SKILLS, WEEKDAYS, type Area, type Employee } from '@/types'
import {
  employeeFormSchema,
  fromEmployeeFormValues,
  toEmployeeFormValues,
  type EmployeeFormValues,
} from './employeeFormSchema'

interface EmployeeFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Edit this employee; undefined = add a new one. */
  employee?: Employee
}

export function EmployeeFormDialog({ open, onOpenChange, employee }: EmployeeFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-primary">{employee ? `Edit ${employee.fullName}` : 'Add employee'}</DialogTitle>
          <DialogDescription>
            Skills, certifications and availability are used to validate every assignment.
          </DialogDescription>
        </DialogHeader>
        {/* The form is only mounted while the dialog is open, so it always starts from fresh values. */}
        <EmployeeForm employee={employee} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

const WEEKDAY_LABELS: Record<(typeof WEEKDAYS)[number], string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}

function EmployeeForm({ employee, onDone }: { employee?: Employee; onDone: () => void }) {
  const defaultMaxHours = useAppStore((s) => s.settings.defaultMaxWeeklyHours)
  const addEmployee = useAppStore((s) => s.addEmployee)
  const updateEmployee = useAppStore((s) => s.updateEmployee)

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: toEmployeeFormValues(employee, defaultMaxHours),
  })

  const onSubmit = (values: EmployeeFormValues) => {
    const input = fromEmployeeFormValues(values)
    if (employee) {
      updateEmployee(employee.id, input)
      toast.success(`${input.fullName} updated`)
    } else {
      addEmployee(input)
      toast.success(`${input.fullName} added`)
    }
    onDone()
  }

  const useAreaCentre = () => {
    const centre = AREA_CENTERS[watch('homeArea') as Area]
    setValue('lat', centre.lat, { shouldValidate: true })
    setValue('lng', centre.lng, { shouldValidate: true })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <section className="grid gap-4 sm:grid-cols-2">
        <FormField label="Full name" htmlFor="fullName" error={errors.fullName?.message} className="sm:col-span-2">
          <Input id="fullName" {...register('fullName')} />
        </FormField>
        <FormField label="Home address" htmlFor="homeAddress" error={errors.homeAddress?.message}>
          <Input id="homeAddress" {...register('homeAddress')} />
        </FormField>
        <FormField label="Home area" htmlFor="homeArea">
          <NativeSelect id="homeArea" {...register('homeArea')}>
            {AREAS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Home latitude" htmlFor="lat" error={errors.lat?.message}>
          <Input id="lat" type="number" step="0.0001" {...register('lat', { valueAsNumber: true })} />
        </FormField>
        <FormField label="Home longitude" htmlFor="lng" error={errors.lng?.message}>
          <Input id="lng" type="number" step="0.0001" {...register('lng', { valueAsNumber: true })} />
        </FormField>
        <div className="sm:col-span-2 -mt-2">
          <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={useAreaCentre}>
            Use the centre of the selected area
          </Button>
        </div>
        <FormField label="Maximum weekly hours" htmlFor="maxWeeklyHours" error={errors.maxWeeklyHours?.message}>
          <Input
            id="maxWeeklyHours"
            type="number"
            step="0.5"
            {...register('maxWeeklyHours', { valueAsNumber: true })}
          />
        </FormField>
        <div className="flex items-end pb-2">
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <label htmlFor="active" className="flex items-center gap-2 text-sm">
                <Checkbox id="active" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />
                Active employee
              </label>
            )}
          />
        </div>
      </section>

      <FormField label="Skills" error={errors.skills?.message}>
        <Controller
          control={control}
          name="skills"
          render={({ field }) => (
            <CheckboxGroup idPrefix="skill" options={SKILLS} value={field.value} onChange={field.onChange} />
          )}
        />
      </FormField>

      <FormField label="Certifications">
        <Controller
          control={control}
          name="certifications"
          render={({ field }) => (
            <CheckboxGroup
              idPrefix="cert"
              options={CERTIFICATIONS}
              value={field.value}
              onChange={field.onChange}
              columns={1}
            />
          )}
        />
      </FormField>

      <FormField label="Preferred work areas" hint="Used as a small bonus in Smart Replacement.">
        <Controller
          control={control}
          name="preferredAreas"
          render={({ field }) => (
            <CheckboxGroup idPrefix="area" options={AREAS} value={field.value} onChange={field.onChange} columns={3} />
          )}
        />
      </FormField>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Weekly availability</legend>
        {WEEKDAYS.map((day) => (
          <div key={day} className="grid grid-cols-[7.5rem_1fr_1fr] items-center gap-3">
            <Controller
              control={control}
              name={`availability.${day}.enabled`}
              render={({ field }) => (
                <label htmlFor={`avail-${day}`} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    id={`avail-${day}`}
                    checked={field.value}
                    onCheckedChange={(c) => field.onChange(c === true)}
                  />
                  {WEEKDAY_LABELS[day]}
                </label>
              )}
            />
            <Input
              type="time"
              aria-label={`${WEEKDAY_LABELS[day]} start`}
              disabled={!watch(`availability.${day}.enabled`)}
              {...register(`availability.${day}.start`)}
            />
            <div>
              <Input
                type="time"
                aria-label={`${WEEKDAY_LABELS[day]} end`}
                disabled={!watch(`availability.${day}.enabled`)}
                {...register(`availability.${day}.end`)}
              />
              {errors.availability?.[day]?.end && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {errors.availability[day]?.end?.message}
                </p>
              )}
            </div>
          </div>
        ))}
      </fieldset>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{employee ? 'Save changes' : 'Add employee'}</Button>
      </DialogFooter>
    </form>
  )
}

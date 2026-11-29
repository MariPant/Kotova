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
import { Textarea } from '@/components/ui/textarea'
import { AREA_CENTERS } from '@/data/areas'
import { useAppStore } from '@/store/useAppStore'
import { AREAS, CERTIFICATIONS, CLEANING_TYPES, PRIORITIES, SKILLS, type Location } from '@/types'
import {
  fromLocationFormValues,
  locationFormSchema,
  toLocationFormValues,
  type LocationFormValues,
} from './locationFormSchema'

interface LocationFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  location?: Location
}

export function LocationFormDialog({ open, onOpenChange, location }: LocationFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-primary">{location ? `Edit ${location.name}` : 'Add location'}</DialogTitle>
          <DialogDescription>
            Customer and site details. Required skills are copied to new shifts at this location.
          </DialogDescription>
        </DialogHeader>
        <LocationForm location={location} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function LocationForm({ location, onDone }: { location?: Location; onDone: () => void }) {
  const employees = useAppStore((s) => s.employees)
  const createLocation = useAppStore((s) => s.createLocation)
  const updateLocation = useAppStore((s) => s.updateLocation)

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: toLocationFormValues(location),
  })

  const onSubmit = (values: LocationFormValues) => {
    const input = fromLocationFormValues(values)
    if (location) {
      updateLocation(location.id, input)
      toast.success(`${input.name} updated`)
    } else {
      createLocation(input)
      toast.success(`${input.name} added`)
    }
    onDone()
  }

  const useAreaCentre = () => {
    const centre = AREA_CENTERS[getValues('area')]
    setValue('lat', centre.lat, { shouldValidate: true })
    setValue('lng', centre.lng, { shouldValidate: true })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <section className="grid gap-4 sm:grid-cols-2">
        <FormField label="Customer name" htmlFor="customerName" error={errors.customerName?.message}>
          <Input id="customerName" {...register('customerName')} />
        </FormField>
        <FormField label="Location name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" {...register('name')} />
        </FormField>
        <FormField label="Address" htmlFor="address" error={errors.address?.message}>
          <Input id="address" {...register('address')} />
        </FormField>
        <FormField label="Area" htmlFor="area">
          <NativeSelect id="area" {...register('area')}>
            {AREAS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Latitude" htmlFor="lat" error={errors.lat?.message}>
          <Input id="lat" type="number" step="0.0001" {...register('lat', { valueAsNumber: true })} />
        </FormField>
        <FormField label="Longitude" htmlFor="lng" error={errors.lng?.message}>
          <Input id="lng" type="number" step="0.0001" {...register('lng', { valueAsNumber: true })} />
        </FormField>
        <div className="-mt-2 sm:col-span-2">
          <Button type="button" variant="link" size="sm" className="h-auto px-0" onClick={useAreaCentre}>
            Use the centre of the selected area
          </Button>
        </div>
        <FormField label="Cleaning type" htmlFor="cleaningType">
          <NativeSelect id="cleaningType" {...register('cleaningType')}>
            {CLEANING_TYPES.map((t) => (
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
        <FormField
          label="Cleaning duration (minutes)"
          htmlFor="duration"
          error={errors.cleaningDurationMinutes?.message}
        >
          <Input
            id="duration"
            type="number"
            step="15"
            {...register('cleaningDurationMinutes', { valueAsNumber: true })}
          />
        </FormField>
        <FormField label="Preferred start time" htmlFor="preferredStartTime" error={errors.preferredStartTime?.message}>
          <Input id="preferredStartTime" type="time" {...register('preferredStartTime')} />
        </FormField>
      </section>

      <FormField label="Required skills" error={errors.requiredSkills?.message}>
        <Controller
          control={control}
          name="requiredSkills"
          render={({ field }) => (
            <CheckboxGroup idPrefix="loc-skill" options={SKILLS} value={field.value} onChange={field.onChange} />
          )}
        />
      </FormField>
      <FormField label="Required certifications">
        <Controller
          control={control}
          name="requiredCertifications"
          render={({ field }) => (
            <CheckboxGroup
              idPrefix="loc-cert"
              options={CERTIFICATIONS}
              value={field.value}
              onChange={field.onChange}
              columns={1}
            />
          )}
        />
      </FormField>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-end pb-2">
          <Controller
            control={control}
            name="recurring"
            render={({ field }) => (
              <label htmlFor="recurring" className="flex items-center gap-2 text-sm">
                <Checkbox id="recurring" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />
                Recurring customer
              </label>
            )}
          />
        </div>
        <FormField label="Regular cleaner" htmlFor="regularCleanerId" error={errors.regularCleanerId?.message}>
          <NativeSelect id="regularCleanerId" {...register('regularCleanerId')}>
            <option value="">— None —</option>
            {employees
              .filter((e) => e.active)
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName}
                </option>
              ))}
          </NativeSelect>
        </FormField>
      </section>

      <FormField label="Special instructions" htmlFor="specialInstructions">
        <Textarea id="specialInstructions" rows={3} {...register('specialInstructions')} />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{location ? 'Save changes' : 'Add location'}</Button>
      </DialogFooter>
    </form>
  )
}

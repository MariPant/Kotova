import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField } from '@/components/common/FormField'
import { PageHeader } from '@/components/common/PageHeader'
import { ResetDemoDataButton } from '@/components/common/ResetDemoDataButton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEFAULT_SETTINGS } from '@/data/defaultSettings'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import type { AppSettings, ScoringWeights } from '@/types'

const num = (label: string, min: number, max: number) =>
  z
    .number({ error: `Enter ${label}.` })
    .min(min, `Minimum ${min}.`)
    .max(max, `Maximum ${max}.`)

const weight = num('a weight', 0, 100)

const settingsSchema = z
  .object({
    companyName: z.string().trim().min(1, 'Enter a company name.'),
    costPerKm: num('a cost', 0, 5),
    roadDistanceMultiplier: num('a multiplier', 1, 3),
    averageSpeedKmh: num('a speed', 5, 120),
    travelBufferMinutes: num('minutes', 0, 120),
    defaultMaxWeeklyHours: num('hours', 1, 60),
    maxMatchingDistanceKm: num('a distance', 5, 200),
    scoringWeights: z.object({
      geographicProximity: weight,
      customerContinuity: weight,
      workloadBalance: weight,
      skillMatch: weight,
      previousLocationProximity: weight,
      preferredWorkArea: weight,
    }),
  })
  .refine((v) => sumWeights(v.scoringWeights) === 100, {
    message: 'The weights must add up to 100 %.',
    path: ['scoringWeights'],
  })

type SettingsFormValues = z.infer<typeof settingsSchema>

function sumWeights(w: Partial<ScoringWeights>): number {
  return Object.values(w).reduce<number>((sum, v) => sum + (Number.isFinite(v) ? Number(v) : 0), 0)
}

const WEIGHT_FIELDS: { key: keyof ScoringWeights; label: string; hint: string }[] = [
  { key: 'geographicProximity', label: 'Geographic proximity', hint: 'Shorter estimated travel = higher score.' },
  { key: 'customerContinuity', label: 'Customer continuity', hint: 'Regular or previous cleaner of this customer.' },
  { key: 'workloadBalance', label: 'Workload balance', hint: 'Fewer hours already scheduled this week.' },
  { key: 'skillMatch', label: 'Skill match', hint: 'Extra relevant skills beyond the required ones.' },
  {
    key: 'previousLocationProximity',
    label: 'Previous location proximity',
    hint: 'Close to where the previous shift ends.',
  },
  { key: 'preferredWorkArea', label: 'Preferred work area', hint: 'Location is in the employee’s preferred area.' },
]

export function SettingsPage() {
  const settings = useAppStore((s) => s.settings)
  const updateSettings = useAppStore((s) => s.updateSettings)

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<SettingsFormValues>({ resolver: zodResolver(settingsSchema), values: settings })

  const weights = useWatch({ control, name: 'scoringWeights' })
  const total = sumWeights(weights ?? {})

  const onSubmit = (values: SettingsFormValues) => {
    const next: AppSettings = { ...values, currency: 'EUR' }
    updateSettings(next)
    toast.success('Settings saved', { description: 'Validation and travel estimates now use the new values.' })
  }

  const numberField = (name: Exclude<keyof SettingsFormValues, 'companyName' | 'scoringWeights'>, step: string) => (
    <Input id={name} type="number" step={step} {...register(name, { valueAsNumber: true })} />
  )

  return (
    <>
      <PageHeader
        title="Settings"
        description="Travel costs, working-hour limits and matching weights. Changes apply immediately to all calculations."
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-4 text-base font-bold text-primary">General</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Company name" htmlFor="companyName" error={errors.companyName?.message}>
              <Input id="companyName" {...register('companyName')} />
            </FormField>
            <FormField label="Currency" htmlFor="currency" hint="The demo uses euros only.">
              <Input id="currency" value="EUR" disabled readOnly />
            </FormField>
          </div>
        </section>

        <section className="rounded-lg border bg-card p-5">
          <h2 className="text-base font-bold text-primary">Travel estimates</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Estimated road distance = straight-line (Haversine) distance × road multiplier. This is an approximation,
            not a real route.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              label="Cost per kilometre (EUR)"
              htmlFor="costPerKm"
              error={errors.costPerKm?.message}
              hint={`Default ${DEFAULT_SETTINGS.costPerKm}`}
            >
              {numberField('costPerKm', '0.01')}
            </FormField>
            <FormField
              label="Road distance multiplier"
              htmlFor="roadDistanceMultiplier"
              error={errors.roadDistanceMultiplier?.message}
              hint={`Default ${DEFAULT_SETTINGS.roadDistanceMultiplier}`}
            >
              {numberField('roadDistanceMultiplier', '0.05')}
            </FormField>
            <FormField
              label="Average speed (km/h)"
              htmlFor="averageSpeedKmh"
              error={errors.averageSpeedKmh?.message}
              hint="Used for travel time."
            >
              {numberField('averageSpeedKmh', '1')}
            </FormField>
            <FormField
              label="Minimum travel buffer (min)"
              htmlFor="travelBufferMinutes"
              error={errors.travelBufferMinutes?.message}
              hint="Extra time required between shifts."
            >
              {numberField('travelBufferMinutes', '5')}
            </FormField>
            <FormField
              label="Max matching distance (km)"
              htmlFor="maxMatchingDistanceKm"
              error={errors.maxMatchingDistanceKm?.message}
              hint="Geographic score is 0 at this estimated distance."
            >
              {numberField('maxMatchingDistanceKm', '1')}
            </FormField>
            <FormField
              label="Default max weekly hours"
              htmlFor="defaultMaxWeeklyHours"
              error={errors.defaultMaxWeeklyHours?.message}
              hint="Pre-filled for new employees."
            >
              {numberField('defaultMaxWeeklyHours', '0.5')}
            </FormField>
          </div>
        </section>

        <section className="rounded-lg border bg-card p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-primary">Smart Replacement weights</h2>
              <p className="text-sm text-muted-foreground">
                Only eligible candidates are scored. Availability, skills, certifications and conflicts are hard
                requirements.
              </p>
            </div>
            <p className={cn('text-sm font-semibold', total === 100 ? 'text-success-strong' : 'text-danger-strong')}>
              Total: {total} %
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WEIGHT_FIELDS.map(({ key, label, hint }) => (
              <FormField
                key={key}
                label={`${label} (%)`}
                htmlFor={key}
                hint={hint}
                error={errors.scoringWeights?.[key]?.message}
              >
                <Input
                  id={key}
                  type="number"
                  step="1"
                  {...register(`scoringWeights.${key}`, { valueAsNumber: true })}
                />
              </FormField>
            ))}
          </div>
          {errors.scoringWeights?.root?.message || errors.scoringWeights?.message ? (
            <p role="alert" className="mt-3 text-sm font-medium text-danger-strong">
              {errors.scoringWeights?.root?.message ?? errors.scoringWeights?.message}
            </p>
          ) : null}
        </section>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!isDirty}>
            Save settings
          </Button>
          <Button type="button" variant="outline" disabled={!isDirty} onClick={() => reset(settings)}>
            Discard changes
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => reset({ ...DEFAULT_SETTINGS }, { keepDefaultValues: true })}
          >
            Restore defaults
          </Button>
        </div>
      </form>

      <section className="mt-10 rounded-lg border border-danger/30 bg-card p-5">
        <h2 className="text-base font-bold text-primary">Demo data</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Restore the original fictional data set. Brand colours are part of the theme (src/styles/brand-tokens.css) and
          are not user-editable.
        </p>
        <ResetDemoDataButton />
      </section>
    </>
  )
}

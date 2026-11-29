import { z } from 'zod'
import { AREA_CENTERS, SERVICE_AREA_BOUNDS as B } from '@/data/areas'
import type { EmployeeInput } from '@/store/useAppStore'
import { AREAS, CERTIFICATIONS, SKILLS, WEEKDAYS, type Employee, type Weekday } from '@/types'
import { timeToMinutes } from '@/utils/dateUtils'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

const daySchema = z
  .object({ enabled: z.boolean(), start: z.string(), end: z.string() })
  .refine(
    (d) => !d.enabled || (TIME.test(d.start) && TIME.test(d.end) && timeToMinutes(d.end) > timeToMinutes(d.start)),
    {
      message: 'End must be after start.',
      path: ['end'],
    },
  )

/** Form validation rules (zod). The form shape is flatter than Employee to be easy to edit. */
export const employeeFormSchema = z.object({
  fullName: z.string().trim().min(3, 'Enter the full name.'),
  homeAddress: z.string().trim().min(3, 'Enter the home address.'),
  homeArea: z.enum(AREAS),
  lat: z
    .number({ error: 'Enter a latitude.' })
    .min(B.minLat, 'Outside the service area.')
    .max(B.maxLat, 'Outside the service area.'),
  lng: z
    .number({ error: 'Enter a longitude.' })
    .min(B.minLng, 'Outside the service area.')
    .max(B.maxLng, 'Outside the service area.'),
  skills: z.array(z.enum(SKILLS)).min(1, 'Select at least one skill.'),
  certifications: z.array(z.enum(CERTIFICATIONS)),
  preferredAreas: z.array(z.enum(AREAS)),
  maxWeeklyHours: z.number({ error: 'Enter a number.' }).min(1, 'At least 1 hour.').max(60, 'At most 60 hours.'),
  active: z.boolean(),
  availability: z.object({
    mon: daySchema,
    tue: daySchema,
    wed: daySchema,
    thu: daySchema,
    fri: daySchema,
    sat: daySchema,
    sun: daySchema,
  }),
})

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>

export function toEmployeeFormValues(employee: Employee | undefined, defaultMaxHours: number): EmployeeFormValues {
  const day = (d: Weekday) => {
    const range = employee
      ? employee.availability[d]
      : d === 'sat' || d === 'sun'
        ? null
        : { start: '07:00', end: '16:00' }
    return { enabled: range !== null, start: range?.start ?? '07:00', end: range?.end ?? '16:00' }
  }
  return {
    fullName: employee?.fullName ?? '',
    homeAddress: employee?.homeAddress ?? '',
    homeArea: employee?.homeArea ?? 'Helsinki',
    lat: employee?.home.lat ?? AREA_CENTERS.Helsinki.lat,
    lng: employee?.home.lng ?? AREA_CENTERS.Helsinki.lng,
    skills: employee?.skills ?? [],
    certifications: employee?.certifications ?? [],
    preferredAreas: employee?.preferredAreas ?? [],
    maxWeeklyHours: employee?.maxWeeklyHours ?? defaultMaxHours,
    active: employee?.active ?? true,
    availability: {
      mon: day('mon'),
      tue: day('tue'),
      wed: day('wed'),
      thu: day('thu'),
      fri: day('fri'),
      sat: day('sat'),
      sun: day('sun'),
    },
  }
}

export function fromEmployeeFormValues(values: EmployeeFormValues): EmployeeInput {
  const availability = Object.fromEntries(
    WEEKDAYS.map((d) => {
      const day = values.availability[d]
      return [d, day.enabled ? { start: day.start, end: day.end } : null]
    }),
  ) as Employee['availability']

  return {
    fullName: values.fullName.trim(),
    homeAddress: values.homeAddress.trim(),
    homeArea: values.homeArea,
    home: { lat: values.lat, lng: values.lng },
    skills: values.skills,
    certifications: values.certifications,
    preferredAreas: values.preferredAreas,
    maxWeeklyHours: values.maxWeeklyHours,
    active: values.active,
    availability,
  }
}

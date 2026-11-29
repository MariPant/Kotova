import { z } from 'zod'
import { AREA_CENTERS, SERVICE_AREA_BOUNDS as B } from '@/data/areas'
import type { LocationInput } from '@/store/useAppStore'
import { AREAS, CERTIFICATIONS, CLEANING_TYPES, PRIORITIES, SKILLS, type Location } from '@/types'

export const locationFormSchema = z
  .object({
    customerName: z.string().trim().min(2, 'Enter the customer name.'),
    name: z.string().trim().min(2, 'Enter a location name.'),
    address: z.string().trim().min(3, 'Enter the address.'),
    area: z.enum(AREAS),
    lat: z
      .number({ error: 'Enter a latitude.' })
      .min(B.minLat, 'Outside the service area.')
      .max(B.maxLat, 'Outside the service area.'),
    lng: z
      .number({ error: 'Enter a longitude.' })
      .min(B.minLng, 'Outside the service area.')
      .max(B.maxLng, 'Outside the service area.'),
    cleaningType: z.enum(CLEANING_TYPES),
    requiredSkills: z.array(z.enum(SKILLS)).min(1, 'Select at least one required skill.'),
    requiredCertifications: z.array(z.enum(CERTIFICATIONS)),
    priority: z.enum(PRIORITIES),
    cleaningDurationMinutes: z
      .number({ error: 'Enter minutes.' })
      .int()
      .min(30, 'At least 30 minutes.')
      .max(720, 'At most 12 hours.'),
    preferredStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm.'),
    specialInstructions: z.string(),
    recurring: z.boolean(),
    regularCleanerId: z.string(), // '' = none
  })
  .refine((v) => !v.recurring || v.regularCleanerId !== '', {
    message: 'Recurring customers need a regular cleaner (Kotova’s familiar-cleaner principle).',
    path: ['regularCleanerId'],
  })

export type LocationFormValues = z.infer<typeof locationFormSchema>

export function toLocationFormValues(location?: Location): LocationFormValues {
  return {
    customerName: location?.customerName ?? '',
    name: location?.name ?? '',
    address: location?.address ?? '',
    area: location?.area ?? 'Helsinki',
    lat: location?.coordinates.lat ?? AREA_CENTERS.Helsinki.lat,
    lng: location?.coordinates.lng ?? AREA_CENTERS.Helsinki.lng,
    cleaningType: location?.cleaningType ?? 'Regular Home Cleaning',
    requiredSkills: location?.requiredSkills ?? ['Regular Home Cleaning'],
    requiredCertifications: location?.requiredCertifications ?? [],
    priority: location?.priority ?? 'Medium',
    cleaningDurationMinutes: location?.cleaningDurationMinutes ?? 180,
    preferredStartTime: location?.preferredStartTime ?? '09:00',
    specialInstructions: location?.specialInstructions ?? '',
    recurring: location?.recurring ?? false,
    regularCleanerId: location?.regularCleanerId ?? '',
  }
}

export function fromLocationFormValues(values: LocationFormValues): LocationInput {
  const { lat, lng, regularCleanerId, ...rest } = values
  return {
    ...rest,
    customerName: rest.customerName.trim(),
    name: rest.name.trim(),
    address: rest.address.trim(),
    specialInstructions: rest.specialInstructions.trim(),
    coordinates: { lat, lng },
    regularCleanerId: regularCleanerId || null,
  }
}

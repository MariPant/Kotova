import { z } from 'zod'
import type { ShiftDraft } from '@/services/schedulingService'
import { CERTIFICATIONS, PRIORITIES, SHIFT_STATUSES, SKILLS, type Shift } from '@/types'
import { timeToMinutes } from '@/utils/dateUtils'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

export const shiftFormSchema = z
  .object({
    locationId: z.string().min(1, 'Choose a location.'),
    employeeId: z.string(), // '' = unassigned
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date.'),
    startTime: z.string().regex(TIME, 'Use HH:mm.'),
    endTime: z.string().regex(TIME, 'Use HH:mm.'),
    priority: z.enum(PRIORITIES),
    status: z.enum(SHIFT_STATUSES),
    requiredSkills: z.array(z.enum(SKILLS)),
    requiredCertifications: z.array(z.enum(CERTIFICATIONS)),
    notes: z.string(),
  })
  .refine(
    (v) => !TIME.test(v.startTime) || !TIME.test(v.endTime) || timeToMinutes(v.endTime) > timeToMinutes(v.startTime),
    {
      message: 'End time must be after start time.',
      path: ['endTime'],
    },
  )

export type ShiftFormValues = z.infer<typeof shiftFormSchema>

export function toShiftFormValues(shift: Shift | undefined, defaults: Partial<ShiftFormValues>): ShiftFormValues {
  return {
    locationId: shift?.locationId ?? '',
    employeeId: shift?.employeeId ?? '',
    date: shift?.date ?? '',
    startTime: shift?.startTime ?? '09:00',
    endTime: shift?.endTime ?? '12:00',
    priority: shift?.priority ?? 'Medium',
    status: shift?.status ?? 'Confirmed',
    requiredSkills: shift?.requiredSkills ?? [],
    requiredCertifications: shift?.requiredCertifications ?? [],
    notes: shift?.notes ?? '',
    ...defaults,
  }
}

export function toShiftDraft(values: ShiftFormValues, id?: string): ShiftDraft {
  return {
    id,
    locationId: values.locationId,
    employeeId: values.employeeId || null,
    date: values.date,
    startTime: values.startTime,
    endTime: values.endTime,
    priority: values.priority,
    status: values.status,
    requiredSkills: values.requiredSkills,
    requiredCertifications: values.requiredCertifications,
    notes: values.notes.trim() || undefined,
  }
}

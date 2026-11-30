import { addHours, format } from 'date-fns'
import { z } from 'zod'
import { MANAGERS } from '@/data/demoContext'
import type { IncidentInput } from '@/services/incidentService'
import { INCIDENT_STATUSES, INCIDENT_TYPES, PRIORITIES, type Incident } from '@/types'
import { combineDateTime, toDateKey } from '@/utils/dateUtils'

export const incidentFormSchema = z.object({
  title: z.string().trim().min(3, 'Enter a short title.'),
  description: z.string(),
  type: z.enum(INCIDENT_TYPES),
  priority: z.enum(PRIORITIES),
  status: z.enum(INCIDENT_STATUSES),
  assignedManager: z.string().min(1, 'Choose a manager.'),
  // The deadline is edited as a date + a 24 h time, like shifts, and stored as an ISO timestamp.
  deadlineDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date.'),
  deadlineTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm.'),
  employeeId: z.string(), // '' = none
  locationId: z.string(), // '' = none
  shiftId: z.string(), // '' = none
})

export type IncidentFormValues = z.infer<typeof incidentFormSchema>

/** New incidents default to a deadline 4 hours from now (rounded to the full hour). */
export function toIncidentFormValues(incident: Incident | undefined, now: Date): IncidentFormValues {
  const deadline = incident ? new Date(incident.deadline) : addHours(now, 4)
  return {
    title: incident?.title ?? '',
    description: incident?.description ?? '',
    type: incident?.type ?? 'Urgent Cleaning Request',
    priority: incident?.priority ?? 'Medium',
    status: incident?.status ?? 'Open',
    assignedManager: incident?.assignedManager ?? MANAGERS[0],
    deadlineDate: toDateKey(deadline),
    deadlineTime: incident ? format(deadline, 'HH:mm') : format(deadline, 'HH:00'),
    employeeId: incident?.employeeId ?? '',
    locationId: incident?.locationId ?? '',
    shiftId: incident?.shiftId ?? '',
  }
}

export function fromIncidentFormValues(values: IncidentFormValues): IncidentInput {
  const { deadlineDate, deadlineTime, ...rest } = values
  return {
    ...rest,
    title: rest.title.trim(),
    description: rest.description.trim(),
    deadline: combineDateTime(deadlineDate, deadlineTime).toISOString(),
    employeeId: rest.employeeId || null,
    locationId: rest.locationId || null,
    shiftId: rest.shiftId || null,
  }
}

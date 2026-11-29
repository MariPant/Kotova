import { subDays, subHours, subMinutes } from 'date-fns'
import type { Incident } from '@/types'
import { addDaysToKey, combineDateTime } from '@/utils/dateUtils'
import { MANAGERS, type DemoContext } from './demoContext'

const [HEIDI, TUOMAS] = MANAGERS

/** 5 incidents: 4 active (one overdue) and 1 resolved. */
export function createDemoIncidents(ctx: DemoContext): Incident[] {
  const { now, today, scenarioDate: D } = ctx
  const at = (date: string, time: string) => combineDateTime(date, time).toISOString()

  return [
    {
      id: 'inc-01',
      type: 'Employee Absence',
      title: 'Anna Korhonen reported sick',
      description:
        'Anna called in sick. Her Monday office cleaning at Pasila Office Center (07:00–12:00) needs a replacement. The customer expects meeting rooms ready by 12:00.',
      employeeId: 'emp-01',
      locationId: 'loc-01',
      shiftId: 'sh-09',
      priority: 'Critical',
      createdAt: subMinutes(now, 40).toISOString(),
      deadline: at(D, '06:00'),
      assignedManager: HEIDI,
      status: 'Open',
    },
    {
      id: 'inc-02',
      type: 'Urgent Cleaning Request',
      title: 'Water leak clean-up at Tikkurila Office',
      description: 'A pipe leak in the kitchen area. Customer asks for floor drying and cleaning as soon as possible.',
      employeeId: null,
      locationId: 'loc-05',
      shiftId: null,
      priority: 'High',
      createdAt: subHours(now, 2).toISOString(),
      deadline: at(addDaysToKey(today, 1), '10:00'),
      assignedManager: TUOMAS,
      status: 'Open',
    },
    {
      id: 'inc-03',
      type: 'Schedule Conflict',
      title: 'Clinic window cleaning has no cleaner',
      description:
        'The window cleaning visit at Järvenpää Health Clinic is still unassigned. Timo is fully booked that day.',
      employeeId: null,
      locationId: 'loc-07',
      shiftId: 'sh-24',
      priority: 'Medium',
      createdAt: subDays(now, 3).toISOString(),
      // Deadline already passed -> shown as overdue.
      deadline: at(addDaysToKey(today, -1), '16:00'),
      assignedManager: HEIDI,
      status: 'Open',
    },
    {
      id: 'inc-04',
      type: 'Customer Request',
      title: 'Virtanen family asks for a later start time',
      description: 'The customer would prefer cleaning to start at 10:00 instead of 09:00 from next week on.',
      employeeId: 'emp-07',
      locationId: 'loc-02',
      shiftId: 'sh-19',
      priority: 'Low',
      createdAt: subDays(now, 1).toISOString(),
      deadline: at(addDaysToKey(D, 1), '12:00'),
      assignedManager: TUOMAS,
      status: 'In Progress',
    },
    {
      id: 'inc-05',
      type: 'Location Issue',
      title: 'New door code at Kerava Townhouse',
      description: 'The customer changed the door code. The new code was shared with Kari.',
      employeeId: 'emp-10',
      locationId: 'loc-06',
      shiftId: null,
      priority: 'Low',
      createdAt: subDays(now, 5).toISOString(),
      deadline: subDays(now, 4).toISOString(),
      assignedManager: TUOMAS,
      status: 'Resolved',
    },
  ]
}

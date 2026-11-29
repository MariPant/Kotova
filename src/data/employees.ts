import type { Employee, TimeRange, Weekday, WeeklyAvailability } from '@/types'
import { addDaysToKey } from '@/utils/dateUtils'
import type { DemoContext } from './demoContext'

/** Build a weekly availability: the same time window on the listed days, off on the others. */
function weekly(days: Weekday[], start: string, end: string): WeeklyAvailability {
  const range: TimeRange = { start, end }
  return {
    mon: days.includes('mon') ? range : null,
    tue: days.includes('tue') ? range : null,
    wed: days.includes('wed') ? range : null,
    thu: days.includes('thu') ? range : null,
    fri: days.includes('fri') ? range : null,
    sat: days.includes('sat') ? range : null,
    sun: days.includes('sun') ? range : null,
  }
}

const MON_FRI: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri']
const MON_SAT: Weekday[] = [...MON_FRI, 'sat']
const ALL_DAYS: Weekday[] = [...MON_SAT, 'sun']

/**
 * 12 fictional employees. Each one is designed to demonstrate a Smart Replacement case
 * for the main scenario (Pasila Office Center, scenario Monday 07:00–12:00,
 * needs Office Cleaning + Floor Care + Occupational Safety Card):
 *
 *  emp-01 Anna      regular cleaner of Pasila, reports sick           -> the absent employee
 *  emp-02 Mikko     nearest qualified, but busy 08:00–11:00 Tikkurila -> rejected: overlapping shift
 *  emp-03 Liisa     very close, but no Floor Care                     -> rejected: missing skill
 *  emp-04 Jari      qualified and free, but lives in Nurmijärvi       -> eligible, far away / expensive
 *  emp-05 Sanna     has cleaned Pasila before                          -> eligible, customer continuity
 *  emp-06 Petri     lives closest of the eligible, extra skills       -> eligible, higher workload (9 h)
 *  emp-07 Johanna   finishes a job in Kallio at 06:30, 2 km away      -> eligible, previous location is
 *                                                                        much closer than her home
 *  emp-08 Timo      next shift 12:15 in Järvenpää                     -> rejected: cannot travel in time
 *  emp-09 Elina     part-time (max 10 h), already 7 h that week        -> rejected: weekly hour limit
 *  emp-10 Kari      only available 12:00–20:00                        -> rejected: not available
 *  emp-11 Aino      on vacation                                       -> rejected: absence
 *  emp-12 Ville     skills OK but no Occupational Safety Card         -> rejected: missing certification
 */
export function createDemoEmployees(ctx: DemoContext): Employee[] {
  const D = ctx.scenarioDate

  return [
    {
      id: 'emp-01',
      fullName: 'Anna Korhonen',
      skills: ['Office Cleaning', 'Floor Care', 'Regular Home Cleaning'],
      certifications: ['Occupational Safety Card', 'Hygiene Passport'],
      availability: weekly(MON_FRI, '06:00', '16:00'),
      absences: [
        { id: 'abs-01', type: 'Sick Leave', from: ctx.today, to: addDaysToKey(D, 1), note: 'Reported sick by phone.' },
      ],
      maxWeeklyHours: 37.5,
      homeAddress: 'Hiihtäjäntie 6, 00810 Helsinki',
      homeArea: 'Helsinki',
      home: { lat: 60.195, lng: 25.03 },
      preferredAreas: ['Helsinki'],
      active: true,
    },
    {
      id: 'emp-02',
      fullName: 'Mikko Laine',
      skills: ['Office Cleaning', 'Floor Care', 'Window Cleaning'],
      certifications: ['Occupational Safety Card'],
      availability: weekly(MON_SAT, '06:00', '18:00'),
      absences: [],
      maxWeeklyHours: 37.5,
      homeAddress: 'Koskelantie 18, 00610 Helsinki',
      homeArea: 'Helsinki',
      home: { lat: 60.214, lng: 24.954 },
      preferredAreas: ['Helsinki', 'Vantaa'],
      active: true,
    },
    {
      id: 'emp-03',
      fullName: 'Liisa Mäkinen',
      skills: ['Office Cleaning', 'Regular Home Cleaning', 'Window Cleaning'],
      certifications: ['Occupational Safety Card', 'Hygiene Passport'],
      availability: weekly(MON_FRI, '06:00', '17:00'),
      absences: [],
      maxWeeklyHours: 30,
      homeAddress: 'Mäkelänkatu 40, 00550 Helsinki',
      homeArea: 'Helsinki',
      home: { lat: 60.195, lng: 24.956 },
      preferredAreas: ['Helsinki'],
      active: true,
    },
    {
      id: 'emp-04',
      fullName: 'Jari Heikkinen',
      skills: ['Office Cleaning', 'Floor Care', 'Regular Home Cleaning', 'Deep Cleaning'],
      certifications: ['Occupational Safety Card'],
      availability: weekly(MON_FRI, '07:00', '19:00'),
      absences: [],
      maxWeeklyHours: 37.5,
      homeAddress: 'Kirkkotie 12, 01900 Nurmijärvi',
      homeArea: 'Nurmijärvi',
      home: { lat: 60.464, lng: 24.807 },
      preferredAreas: ['Nurmijärvi', 'Tuusula'],
      active: true,
    },
    {
      id: 'emp-05',
      fullName: 'Sanna Lehtonen',
      skills: ['Office Cleaning', 'Floor Care', 'Deep Cleaning'],
      certifications: ['Occupational Safety Card', 'Cleaning Professional Qualification'],
      availability: weekly(MON_FRI, '06:00', '17:00'),
      absences: [],
      maxWeeklyHours: 37.5,
      homeAddress: 'Myyrmäenraitti 5, 01600 Vantaa',
      homeArea: 'Vantaa',
      home: { lat: 60.261, lng: 24.855 },
      preferredAreas: ['Vantaa', 'Helsinki'],
      active: true,
    },
    {
      id: 'emp-06',
      fullName: 'Petri Salminen',
      skills: ['Office Cleaning', 'Floor Care', 'Deep Cleaning', 'Carpet Care', 'Move-out Cleaning'],
      certifications: ['Occupational Safety Card'],
      availability: weekly(ALL_DAYS, '06:00', '20:00'),
      absences: [],
      maxWeeklyHours: 37.5,
      homeAddress: 'Fredrikinkatu 30, 00120 Helsinki',
      homeArea: 'Helsinki',
      home: { lat: 60.169, lng: 24.932 },
      preferredAreas: ['Helsinki', 'Kauniainen'],
      active: true,
    },
    {
      id: 'emp-07',
      fullName: 'Johanna Koskinen',
      skills: ['Office Cleaning', 'Floor Care', 'Move-out Cleaning', 'Regular Home Cleaning'],
      certifications: ['Occupational Safety Card', 'Hygiene Passport'],
      availability: weekly(MON_SAT, '05:00', '17:00'),
      absences: [],
      maxWeeklyHours: 37.5,
      homeAddress: 'Hevosenkenkä 3, 02600 Espoo',
      homeArea: 'Espoo',
      home: { lat: 60.219, lng: 24.813 },
      preferredAreas: ['Espoo', 'Helsinki'],
      active: true,
    },
    {
      id: 'emp-08',
      fullName: 'Timo Nieminen',
      skills: ['Window Cleaning', 'Office Cleaning', 'Floor Care'],
      certifications: ['Occupational Safety Card'],
      availability: weekly(ALL_DAYS, '06:00', '20:00'),
      absences: [],
      maxWeeklyHours: 37.5,
      homeAddress: 'Hyryläntie 8, 04300 Tuusula',
      homeArea: 'Tuusula',
      home: { lat: 60.403, lng: 25.025 },
      preferredAreas: ['Järvenpää', 'Tuusula', 'Kerava'],
      active: true,
    },
    {
      id: 'emp-09',
      fullName: 'Elina Hämäläinen',
      skills: ['Office Cleaning', 'Floor Care', 'Regular Home Cleaning', 'Deep Cleaning'],
      certifications: ['Occupational Safety Card'],
      availability: weekly(['mon', 'tue', 'wed', 'thu'], '06:00', '16:00'),
      absences: [],
      maxWeeklyHours: 10, // part-time student contract
      homeAddress: 'Runeberginkatu 50, 00260 Helsinki',
      homeArea: 'Helsinki',
      home: { lat: 60.185, lng: 24.92 },
      preferredAreas: ['Helsinki', 'Espoo'],
      active: true,
    },
    {
      id: 'emp-10',
      fullName: 'Kari Rantanen',
      skills: ['Office Cleaning', 'Floor Care', 'Regular Home Cleaning'],
      certifications: ['Occupational Safety Card'],
      availability: weekly(ALL_DAYS, '12:00', '20:00'),
      absences: [],
      maxWeeklyHours: 25,
      homeAddress: 'Asemankatu 14, 04200 Kerava',
      homeArea: 'Kerava',
      home: { lat: 60.4, lng: 25.11 },
      preferredAreas: ['Kerava', 'Järvenpää'],
      active: true,
    },
    {
      id: 'emp-11',
      fullName: 'Aino Järvinen',
      skills: ['Office Cleaning', 'Floor Care', 'Window Cleaning', 'Deep Cleaning'],
      certifications: ['Occupational Safety Card'],
      availability: weekly(MON_FRI, '06:00', '16:00'),
      absences: [
        {
          id: 'abs-02',
          type: 'On Vacation',
          from: addDaysToKey(D, -10),
          to: addDaysToKey(D, 6),
          note: 'Annual leave.',
        },
      ],
      maxWeeklyHours: 37.5,
      homeAddress: 'Matinkatu 20, 02230 Espoo',
      homeArea: 'Espoo',
      home: { lat: 60.16, lng: 24.74 },
      preferredAreas: ['Espoo', 'Kauniainen'],
      active: true,
    },
    {
      id: 'emp-12',
      fullName: 'Ville Lindholm',
      skills: ['Office Cleaning', 'Floor Care', 'Regular Home Cleaning'],
      certifications: ['Hygiene Passport'],
      availability: weekly(MON_FRI, '06:00', '18:00'),
      absences: [],
      maxWeeklyHours: 37.5,
      homeAddress: 'Työpajankatu 2, 00580 Helsinki',
      homeArea: 'Helsinki',
      home: { lat: 60.187, lng: 24.977 },
      preferredAreas: ['Helsinki'],
      active: true,
    },
  ]
}

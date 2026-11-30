import { createDemoData } from '@/data/demoData'
import type { AppData, Location } from '@/types'
import { getBounds, getCandidateJourney, getOperationsMapPoints } from './mapService'
import { findReplacementCandidates } from './replacementService'

const NOW = new Date(2026, 10, 29, 9, 0) // scenario Monday = 30.11.2026
let data: AppData

beforeEach(() => {
  data = createDemoData(NOW)
})

describe('getOperationsMapPoints', () => {
  it('returns every location and the home of every active employee', () => {
    const points = getOperationsMapPoints(data, NOW)
    expect(points.filter((p) => p.kind === 'location')).toHaveLength(data.locations.length)
    expect(points.filter((p) => p.kind === 'home')).toHaveLength(data.employees.filter((e) => e.active).length)
  })

  it('flags exactly the locations listed in Urgent Issues', () => {
    const flagged = getOperationsMapPoints(data, NOW)
      .filter((p) => p.attention)
      .map((p) => p.id)
    expect(flagged).toContain('location-loc-01') // sh-09 needs a replacement
    expect(flagged).toContain('location-loc-07') // overdue incident inc-03
    expect(flagged).not.toContain('location-loc-02') // only a Low-priority customer request
  })

  it('shows employees working right now at their shift location', () => {
    const shift = data.shifts.find((s) => s.id === 'sh-09')!
    const during = new Date(2026, 10, 30, 8, 0) // Monday 08:00
    // Give the scenario shift to Sanna -> she is "working now" at Pasila.
    data.shifts = data.shifts.map((s) => (s.id === shift.id ? { ...s, employeeId: 'emp-05', status: 'Confirmed' } : s))
    const working = getOperationsMapPoints(data, during).filter((p) => p.kind === 'working')
    const pasila = data.locations.find((l) => l.id === 'loc-01') as Location
    expect(working).toContainEqual(
      expect.objectContaining({ label: 'Sanna Lehtonen', coordinates: pasila.coordinates }),
    )
  })
})

describe('getCandidateJourney', () => {
  it('starts at the previous shift (Johanna in Kallio) and ends at the shift location', () => {
    const result = findReplacementCandidates('sh-09', data)!
    const johanna = result.candidates.find((c) => c.employee.id === 'emp-07')!
    const [leg] = getCandidateJourney(johanna, result.location)
    expect(leg?.fromLabel).toContain('Kallio')
    expect(leg?.to).toEqual(result.location.coordinates)
    expect(leg?.estimatedRoadKm).toBeCloseTo(johanna.travel.trip.estimatedRoadKm)
  })

  it('adds a second leg to the next shift that day (Petri: sh-13 at 14:00)', () => {
    const result = findReplacementCandidates('sh-09', data)!
    const petri = result.candidates.find((c) => c.employee.id === 'emp-06')!
    const legs = getCandidateJourney(petri, result.location)
    expect(legs).toHaveLength(2)
    expect(legs[1]?.from).toEqual(result.location.coordinates)
    expect(legs[1]?.toLabel).toContain('(next shift)')
  })

  it('has a single leg when there is no later shift that day', () => {
    const result = findReplacementCandidates('sh-09', data)!
    const sanna = result.candidates.find((c) => c.employee.id === 'emp-05')!
    expect(getCandidateJourney(sanna, result.location)).toHaveLength(1)
  })
})

describe('getBounds', () => {
  it('wraps all points with a margin', () => {
    const bounds = getBounds(
      [
        { lat: 60.1, lng: 24.9 },
        { lat: 60.3, lng: 25.1 },
      ],
      0.01,
    )!
    // Floating point: compare with toBeCloseTo, not exact equality.
    const [[south, west], [north, east]] = bounds
    expect(south).toBeCloseTo(60.09)
    expect(west).toBeCloseTo(24.89)
    expect(north).toBeCloseTo(60.31)
    expect(east).toBeCloseTo(25.11)
    expect(getBounds([])).toBeNull()
  })
})

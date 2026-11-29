import { createDemoData } from '@/data/demoData'
import type { AppData } from '@/types'
import { findReplacementCandidates, sortCandidates, type ReplacementResult } from './replacementService'

const NOW = new Date(2026, 10, 29, 9, 0) // scenario: Anna sick on Monday 30.11.2026, Pasila 07:00–12:00
let data: AppData
let result: ReplacementResult

beforeEach(() => {
  data = createDemoData(NOW)
  result = findReplacementCandidates('sh-09', data)!
})

const candidate = (id: string) => result.candidates.find((c) => c.employee.id === id)!
const rejectionCodes = (id: string) => result.rejected.find((r) => r.employee.id === id)?.issues.map((i) => i.code)

describe('eligibility (hard requirements)', () => {
  it('finds exactly the four eligible employees of the demo scenario', () => {
    expect(result.candidates.map((c) => c.employee.fullName).sort()).toEqual([
      'Jari Heikkinen',
      'Johanna Koskinen',
      'Petri Salminen',
      'Sanna Lehtonen',
    ])
  })

  it('lists every other employee as rejected with the exact reason', () => {
    expect(result.rejected).toHaveLength(8)
    expect(rejectionCodes('emp-01')).toContain('ABSENT')
    expect(rejectionCodes('emp-02')).toContain('OVERLAP')
    expect(rejectionCodes('emp-03')).toContain('MISSING_SKILLS')
    expect(rejectionCodes('emp-08')).toContain('TRAVEL_TO_NEXT')
    expect(rejectionCodes('emp-09')).toContain('MAX_WEEKLY_HOURS')
    expect(rejectionCodes('emp-10')).toContain('OUTSIDE_AVAILABILITY')
    expect(rejectionCodes('emp-11')).toContain('ABSENT')
    expect(rejectionCodes('emp-12')).toContain('MISSING_CERTIFICATIONS')
  })

  it('reports that the regular cleaner is unavailable', () => {
    expect(result.regularCleaner).toMatchObject({ available: false })
    expect(result.regularCleaner?.employee.fullName).toBe('Anna Korhonen')
  })

  it('never lists a rejected employee as a candidate', () => {
    const rejectedIds = new Set(result.rejected.map((r) => r.employee.id))
    expect(result.candidates.some((c) => rejectedIds.has(c.employee.id))).toBe(false)
  })
})

describe('geographic optimisation', () => {
  it('uses the previous shift location when it is closer than home (Johanna, Kallio -> Pasila)', () => {
    const johanna = candidate('emp-07')
    expect(johanna.travel.origin.kind).toBe('previousShift')
    expect(johanna.travel.trip.estimatedRoadKm).toBeCloseTo(2.4, 1)
    expect(johanna.travel.fromHome.estimatedRoadKm).toBeGreaterThan(8)
    expect(johanna.scores.previousLocationProximity).toBeGreaterThan(90)
  })

  it('makes the far-away employee expensive (Jari, Nurmijärvi)', () => {
    const jari = candidate('emp-04')
    expect(jari.travel.trip.estimatedRoadKm).toBeGreaterThan(35)
    expect(jari.travel.trip.estimatedCost).toBeCloseTo(jari.travel.trip.estimatedRoadKm * 0.53, 10)
    expect(jari.scores.geographicProximity).toBeLessThan(10)
  })
})

describe('scoring', () => {
  it('gives customer continuity to the previous cleaner only', () => {
    expect(candidate('emp-05')).toMatchObject({ familiarity: 'Previous Cleaner', previousVisits: 1 })
    expect(candidate('emp-05').scores.customerContinuity).toBe(65)
    expect(candidate('emp-06').familiarity).toBe('New Replacement')
    expect(candidate('emp-06').scores.customerContinuity).toBe(0)
  })

  it('ranks Johanna first: closest effective trip outweighs Sanna’s continuity at default weights', () => {
    expect(result.candidates.map((c) => c.employee.id)).toEqual(['emp-07', 'emp-05', 'emp-06', 'emp-04'])
    expect(result.recommended?.employee.id).toBe('emp-07')
    expect(candidate('emp-07').totalScore).toBeCloseTo(68, 0)
    // Clear gaps, so the ranking is not decided by rounding.
    const [first, second, third] = result.candidates.map((c) => c.totalScore)
    expect(first! - second!).toBeGreaterThan(1)
    expect(second! - third!).toBeGreaterThan(1)
  })

  it('reacts to the weights in Settings (more continuity -> Sanna first)', () => {
    data.settings.scoringWeights = {
      ...data.settings.scoringWeights,
      customerContinuity: 30,
      previousLocationProximity: 0,
    }
    const reweighted = findReplacementCandidates('sh-09', data)!
    expect(reweighted.recommended?.employee.id).toBe('emp-05')
  })

  it('is deterministic (no random scores)', () => {
    expect(findReplacementCandidates('sh-09', createDemoData(NOW))).toEqual(
      findReplacementCandidates('sh-09', createDemoData(NOW)),
    )
  })

  it('puts an eligible regular cleaner first, even with a lower score', () => {
    // Make Sanna the regular cleaner of Pasila.
    data.locations = data.locations.map((l) => (l.id === 'loc-01' ? { ...l, regularCleanerId: 'emp-05' } : l))
    const withRegular = findReplacementCandidates('sh-09', data)!
    expect(withRegular.candidates[0]?.employee.id).toBe('emp-05')
    expect(withRegular.candidates[0]?.familiarity).toBe('Regular Cleaner')
    expect(withRegular.regularCleaner?.available).toBe(true)
  })

  it('explains the recommendation with real numbers', () => {
    const reasons = candidate('emp-07').reasons.join('\n')
    expect(reasons).toContain('Available for the entire shift')
    expect(reasons).toContain('All required skills matched: Office Cleaning, Floor Care.')
    expect(reasons).toContain('No schedule conflicts.')
    expect(reasons).toContain('Starts from the previous shift at Kallio Studio Apartment')
    expect(reasons).toMatch(/Estimated travel cost: \d+\.\d{2} EUR\./)
    expect(reasons).toContain('Weekly workload: 4.5 h scheduled → 9.5 h with this shift')
  })
})

describe('sortCandidates', () => {
  const order = (mode: Parameters<typeof sortCandidates>[1]) =>
    sortCandidates(result.candidates, mode).map((c) => c.employee.id)

  it('sorts by lowest travel cost and shortest distance', () => {
    expect(order('Lowest Travel Cost')[0]).toBe('emp-07')
    expect(order('Lowest Travel Cost').at(-1)).toBe('emp-04')
    expect(order('Shortest Distance')).toEqual(order('Lowest Travel Cost'))
  })

  it('sorts by customer continuity', () => {
    expect(order('Best Customer Continuity')[0]).toBe('emp-05')
  })

  it('sorts by lowest workload (relative to each limit)', () => {
    expect(order('Lowest Workload')[0]).toBe('emp-05') // 3 h of 37.5 h
  })

  it('does not mutate the input', () => {
    const before = result.candidates.map((c) => c.employee.id)
    sortCandidates(result.candidates, 'Lowest Workload')
    expect(result.candidates.map((c) => c.employee.id)).toEqual(before)
  })
})

describe('edge cases', () => {
  it('returns null for an unknown shift', () => {
    expect(findReplacementCandidates('nope', data)).toBeNull()
  })

  it('works for an unassigned shift (no absent employee)', () => {
    const open = findReplacementCandidates('sh-24', data)!
    expect(open.candidates.length + open.rejected.length).toBe(12)
  })
})

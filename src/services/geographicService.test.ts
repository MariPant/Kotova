import { createDemoData } from '@/data/demoData'
import { DEFAULT_SETTINGS } from '@/data/defaultSettings'
import type { Employee } from '@/types'
import { haversineKm } from '@/utils/distanceUtils'
import {
  estimateRoadKm,
  estimateTravel,
  estimateTravelCost,
  estimateTravelMinutes,
  getTravelOrigin,
} from './geographicService'

const PASILA = { lat: 60.1989, lng: 24.933 }
const KALLIO = { lat: 60.1841, lng: 24.9505 }

describe('haversineKm', () => {
  it('returns 0 for the same point', () => {
    expect(haversineKm(PASILA, PASILA)).toBe(0)
  })

  it('returns ~111.2 km for one degree of latitude', () => {
    expect(haversineKm({ lat: 60, lng: 25 }, { lat: 61, lng: 25 })).toBeCloseTo(111.19, 1)
  })

  it('is symmetric', () => {
    expect(haversineKm(PASILA, KALLIO)).toBeCloseTo(haversineKm(KALLIO, PASILA), 10)
  })

  it('matches a known distance (Helsinki centre -> Tampere centre ≈ 160 km)', () => {
    const helsinki = { lat: 60.1699, lng: 24.9384 }
    const tampere = { lat: 61.4978, lng: 23.761 }
    expect(haversineKm(helsinki, tampere)).toBeGreaterThan(155)
    expect(haversineKm(helsinki, tampere)).toBeLessThan(165)
  })
})

describe('travel estimates', () => {
  it('estimates road distance with the multiplier (default 1.25)', () => {
    expect(estimateRoadKm(10, 1.25)).toBe(12.5)
    expect(estimateRoadKm(10, 1.4)).toBe(14)
  })

  it('calculates travel cost with cost per km (default 0.53 EUR)', () => {
    expect(estimateTravelCost(10, 0.53)).toBeCloseTo(5.3)
    expect(estimateTravelCost(0, 0.53)).toBe(0)
  })

  it('rounds travel time up to whole minutes', () => {
    expect(estimateTravelMinutes(35, 35)).toBe(60)
    expect(estimateTravelMinutes(1, 35)).toBe(2) // 1.71 min -> 2
    expect(estimateTravelMinutes(0, 35)).toBe(0)
  })

  it('keeps straight-line and estimated road distance separate', () => {
    const travel = estimateTravel(PASILA, KALLIO, DEFAULT_SETTINGS)
    expect(travel.estimatedRoadKm).toBeCloseTo(travel.straightLineKm * 1.25, 10)
    expect(travel.estimatedCost).toBeCloseTo(travel.estimatedRoadKm * 0.53, 10)
  })

  it('reacts to changed settings', () => {
    const cheap = estimateTravel(PASILA, KALLIO, DEFAULT_SETTINGS)
    const expensive = estimateTravel(PASILA, KALLIO, { ...DEFAULT_SETTINGS, costPerKm: 1.06 })
    expect(expensive.estimatedCost).toBeCloseTo(cheap.estimatedCost * 2, 10)
  })
})

describe('getTravelOrigin', () => {
  const data = createDemoData(new Date(2026, 10, 29, 9, 0))
  const find = (id: string) => data.employees.find((e) => e.id === id) as Employee
  const scenarioShift = data.shifts.find((s) => s.id === 'sh-09')!

  it('starts from the previous shift location when the employee works earlier that day', () => {
    // Johanna finishes in Kallio at 06:30.
    const origin = getTravelOrigin(find('emp-07'), scenarioShift, data.shifts, data.locations)
    expect(origin.kind).toBe('previousShift')
    expect(origin.coordinates).toEqual(KALLIO)
  })

  it('starts from home otherwise', () => {
    const origin = getTravelOrigin(find('emp-05'), scenarioShift, data.shifts, data.locations)
    expect(origin.kind).toBe('home')
    expect(origin.coordinates).toEqual(find('emp-05').home)
  })
})

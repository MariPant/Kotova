import { DEFAULT_SETTINGS } from '@/data/defaultSettings'
import {
  continuityScore,
  geographicScore,
  skillMatchScore,
  weightedContributions,
  weightedTotal,
  workloadScore,
} from './scoringUtils'

describe('geographicScore', () => {
  it('decreases as the estimated distance increases', () => {
    expect(geographicScore(0, 40)).toBe(100)
    expect(geographicScore(10, 40)).toBe(75)
    expect(geographicScore(20, 40)).toBe(50)
    expect(geographicScore(2, 40)).toBeGreaterThan(geographicScore(5, 40))
  })

  it('is 0 at or beyond the max matching distance', () => {
    expect(geographicScore(40, 40)).toBe(0)
    expect(geographicScore(80, 40)).toBe(0)
  })
})

describe('continuityScore', () => {
  it('rewards the regular cleaner most, then previous cleaners by number of visits', () => {
    expect(continuityScore('Regular Cleaner', 0)).toBe(100)
    expect(continuityScore('Previous Cleaner', 1)).toBe(65)
    expect(continuityScore('Previous Cleaner', 2)).toBe(80)
    expect(continuityScore('Previous Cleaner', 10)).toBe(95) // never above the regular cleaner
    expect(continuityScore('New Replacement', 0)).toBe(0)
  })
})

describe('workloadScore', () => {
  it('favours employees with fewer scheduled hours relative to their limit', () => {
    expect(workloadScore(0, 37.5)).toBe(100)
    expect(workloadScore(30, 37.5)).toBeCloseTo(20)
    expect(workloadScore(5, 10)).toBe(50)
    expect(workloadScore(50, 37.5)).toBe(0)
  })
})

describe('skillMatchScore', () => {
  it('starts at 50 (all mandatory skills met) and rewards extra relevant skills', () => {
    expect(skillMatchScore(0, 3)).toBe(50)
    expect(skillMatchScore(3, 3)).toBe(100)
    expect(skillMatchScore(1, 2)).toBe(75)
    expect(skillMatchScore(0, 0)).toBe(100)
  })
})

describe('weightedTotal', () => {
  const weights = DEFAULT_SETTINGS.scoringWeights
  const all = (v: number) => ({
    geographicProximity: v,
    customerContinuity: v,
    workloadBalance: v,
    skillMatch: v,
    previousLocationProximity: v,
    preferredWorkArea: v,
  })

  it('combines component scores with the 35/20/15/15/10/5 weights', () => {
    expect(weightedTotal(all(100), weights)).toBe(100)
    expect(weightedTotal(all(0), weights)).toBe(0)
    // Only geography perfect -> 35 points.
    expect(weightedTotal({ ...all(0), geographicProximity: 100 }, weights)).toBe(35)
    expect(weightedTotal({ ...all(0), customerContinuity: 100 }, weights)).toBe(20)
  })

  it('contributions add up to the total', () => {
    const scores = { ...all(50), geographicProximity: 90, customerContinuity: 65 }
    const sum = Object.values(weightedContributions(scores, weights)).reduce((a, b) => a + b, 0)
    expect(sum).toBeCloseTo(weightedTotal(scores, weights), 10)
  })
})

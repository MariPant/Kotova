import type { ScoringWeights } from '@/types'

/**
 * Smart Replacement scoring formulas. Every component score is 0–100 and is calculated
 * from real data — never random. The total is the weighted average using the weights from Settings.
 */

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value))

/**
 * Geographic score: 100 at 0 km, falls linearly, 0 at `maxDistanceKm` (Settings → Max matching distance).
 * Example (max 40 km): 2 km -> 95, 10 km -> 75, 40 km or more -> 0.
 */
export function geographicScore(estimatedKm: number, maxDistanceKm: number): number {
  return clamp((1 - estimatedKm / maxDistanceKm) * 100)
}

export type FamiliarityLevel = 'Regular Cleaner' | 'Previous Cleaner' | 'New Replacement'

/**
 * Customer continuity (Kotova: a familiar cleaner for recurring customers).
 * Regular cleaner -> 100; previous cleaner -> 50 + 15 per completed visit (max 95); new -> 0.
 */
export function continuityScore(level: FamiliarityLevel, previousVisits: number): number {
  if (level === 'Regular Cleaner') return 100
  if (level === 'Previous Cleaner') return Math.min(95, 50 + 15 * previousVisits)
  return 0
}

/** Workload balance: share of the weekly limit still free. 0 h of 37.5 -> 100, 30 h of 37.5 -> 20. */
export function workloadScore(hoursAlreadyScheduled: number, maxWeeklyHours: number): number {
  return clamp((1 - hoursAlreadyScheduled / maxWeeklyHours) * 100)
}

/**
 * Skill match. Mandatory skills are a hard requirement (checked before scoring),
 * so every scored candidate starts at 50; extra relevant skills add up to another 50.
 */
export function skillMatchScore(extraRelevantSkills: number, possibleExtraSkills: number): number {
  if (possibleExtraSkills === 0) return 100
  return clamp(50 + 50 * (extraRelevantSkills / possibleExtraSkills))
}

/** Weighted average of the component scores. Weights are percentages (normally adding up to 100). */
export function weightedTotal(scores: ScoringWeights, weights: ScoringWeights): number {
  const keys = Object.keys(weights) as (keyof ScoringWeights)[]
  const weightSum = keys.reduce((sum, k) => sum + weights[k], 0)
  if (weightSum === 0) return 0
  return keys.reduce((sum, k) => sum + scores[k] * weights[k], 0) / weightSum
}

/** How many points each component adds to the total (for the score breakdown). */
export function weightedContributions(scores: ScoringWeights, weights: ScoringWeights): ScoringWeights {
  const weightSum = Object.values(weights).reduce((a, b) => a + b, 0) || 1
  const contribution = (k: keyof ScoringWeights) => (scores[k] * weights[k]) / weightSum
  return {
    geographicProximity: contribution('geographicProximity'),
    customerContinuity: contribution('customerContinuity'),
    workloadBalance: contribution('workloadBalance'),
    skillMatch: contribution('skillMatch'),
    previousLocationProximity: contribution('previousLocationProximity'),
    preferredWorkArea: contribution('preferredWorkArea'),
  }
}

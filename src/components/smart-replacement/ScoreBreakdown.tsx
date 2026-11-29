import type { ScoringWeights } from '@/types'
import type { Candidate } from '@/services/replacementService'

const LABELS: Record<keyof ScoringWeights, string> = {
  geographicProximity: 'Geographic proximity',
  customerContinuity: 'Customer continuity',
  workloadBalance: 'Workload balance',
  skillMatch: 'Skill match',
  previousLocationProximity: 'Previous location proximity',
  preferredWorkArea: 'Preferred work area',
}

/**
 * Transparent score: each row shows the component score (0–100), its weight and
 * the points it adds. The points add up to the total.
 */
export function ScoreBreakdown({ candidate, weights }: { candidate: Candidate; weights: ScoringWeights }) {
  const keys = Object.keys(LABELS) as (keyof ScoringWeights)[]
  return (
    <div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="pb-2 font-medium">Criterion</th>
            <th className="pb-2 text-right font-medium">Score</th>
            <th className="pb-2 text-right font-medium">Weight</th>
            <th className="pb-2 text-right font-medium">Points</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((key) => (
            <tr key={key}>
              <td className="py-1.5 pr-2">
                <p>{LABELS[key]}</p>
                <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden="true">
                  <div className="h-full rounded-r-[4px] bg-secondary" style={{ width: `${candidate.scores[key]}%` }} />
                </div>
              </td>
              <td className="py-1.5 text-right tabular-nums">{candidate.scores[key].toFixed(0)}</td>
              <td className="py-1.5 text-right text-muted-foreground tabular-nums">{weights[key]} %</td>
              <td className="py-1.5 text-right font-semibold tabular-nums">
                {candidate.contributions[key].toFixed(1)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t">
            <td colSpan={3} className="pt-2 font-semibold">
              Total score
            </td>
            <td className="pt-2 text-right font-heading text-lg font-extrabold text-primary tabular-nums">
              {candidate.totalScore.toFixed(1)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

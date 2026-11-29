import { CheckCircle2 } from 'lucide-react'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import type { Candidate, ReplacementResult } from '@/services/replacementService'
import type { ScoringWeights } from '@/types'
import { formatCurrency, formatKm } from '@/utils/formatUtils'
import { AssignReplacementButton } from './AssignReplacementButton'
import { FamiliarityBadge } from './FamiliarityBadge'
import { ScoreBreakdown } from './ScoreBreakdown'

interface CandidateDetailsProps {
  candidate: Candidate
  result: ReplacementResult
  isRecommended: boolean
  weights: ScoringWeights
  currency: string
  onAssigned: (candidate: Candidate) => void
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex justify-between gap-3 border-b py-1.5 text-sm last:border-0">
      <dt className="text-muted-foreground">
        {label}
        {hint && <span className="block text-xs">{hint}</span>}
      </dt>
      <dd className="text-right font-medium tabular-nums">{value}</dd>
    </div>
  )
}

export function CandidateDetails({
  candidate: c,
  result,
  isRecommended,
  weights,
  currency,
  onAssigned,
}: CandidateDetailsProps) {
  const { travel } = c
  return (
    <section aria-label={`Details for ${c.employee.fullName}`} className="space-y-5 rounded-lg border bg-card p-5">
      <header className="flex flex-wrap items-center gap-4 border-b pb-4">
        <EmployeeAvatar name={c.employee.fullName} size="lg" />
        <div className="min-w-0 flex-1">
          {isRecommended && <p className="text-xs font-bold tracking-wide text-secondary uppercase">Recommended</p>}
          <h2 className="text-lg font-bold text-primary">{c.employee.fullName}</h2>
          <div className="mt-1">
            <FamiliarityBadge level={c.familiarity} />
          </div>
        </div>
        <div className="text-right">
          <p className="font-heading text-3xl font-extrabold text-primary tabular-nums">{c.totalScore.toFixed(1)}</p>
          <p className="text-xs text-muted-foreground">of 100</p>
        </div>
        <div className="hidden sm:block">
          <AssignReplacementButton candidate={c} result={result} onAssigned={onAssigned} size="lg" />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div>
          <h3 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Why is this candidate recommended?
          </h3>
          <ul className="space-y-1.5">
            {c.reasons.map((reason) => (
              <li key={reason} className="flex items-start gap-2 text-sm">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                {reason}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-1 text-xs font-bold tracking-wide text-muted-foreground uppercase">Travel (estimated)</h3>
          <dl>
            <Row
              label="Distance from home"
              value={formatKm(travel.fromHome.estimatedRoadKm)}
              hint={`straight-line ${formatKm(travel.fromHome.straightLineKm)}`}
            />
            <Row
              label="Distance from previous location"
              value={travel.fromPrevious ? formatKm(travel.fromPrevious.estimatedRoadKm) : '—'}
              hint={travel.fromPrevious ? travel.origin.label : 'no earlier shift that day'}
            />
            <Row
              label="Estimated travel distance"
              value={formatKm(travel.trip.estimatedRoadKm)}
              hint={`from ${travel.origin.kind === 'home' ? 'home' : 'previous shift'}`}
            />
            <Row label="Estimated travel time" value={`${travel.trip.estimatedMinutes} min`} />
            <Row label="Estimated travel cost" value={formatCurrency(travel.trip.estimatedCost, currency)} />
          </dl>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Score breakdown</h3>
          <ScoreBreakdown candidate={c} weights={weights} />
        </div>
      </div>

      <div className="sm:hidden">
        <AssignReplacementButton candidate={c} result={result} onAssigned={onAssigned} size="lg" />
      </div>
    </section>
  )
}

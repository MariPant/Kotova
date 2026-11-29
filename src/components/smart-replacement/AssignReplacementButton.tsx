import { UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Button } from '@/components/ui/button'
import type { Candidate, ReplacementResult } from '@/services/replacementService'
import { useAppStore } from '@/store/useAppStore'
import { formatDate } from '@/utils/dateUtils'
import { formatCurrency, formatKm } from '@/utils/formatUtils'

interface AssignReplacementButtonProps {
  candidate: Candidate
  result: ReplacementResult
  onAssigned: (candidate: Candidate) => void
  size?: 'default' | 'sm' | 'lg'
}

/** The manager must confirm: nothing is assigned automatically. */
export function AssignReplacementButton({
  candidate,
  result,
  onAssigned,
  size = 'default',
}: AssignReplacementButtonProps) {
  const assignReplacement = useAppStore((s) => s.assignReplacement)
  const absent = useAppStore((s) => s.employees.find((e) => e.id === result.shift.employeeId))
  const currency = useAppStore((s) => s.settings.currency)
  const { shift, location } = result

  if (candidate.isCurrentAssignee) {
    return (
      <Button size={size} variant="outline" disabled>
        Currently assigned
      </Button>
    )
  }

  return (
    <ConfirmDialog
      trigger={
        <Button size={size} className="font-bold tracking-wide uppercase">
          <UserCheck /> Assign replacement
        </Button>
      }
      title={`Assign ${candidate.employee.fullName}?`}
      description={
        <span className="block space-y-2">
          <span className="block">
            {location.name}, {formatDate(shift.date)} {shift.startTime}–{shift.endTime}
          </span>
          <span className="block">
            {absent && shift.status === 'Needs Replacement'
              ? `${absent.fullName} will be removed from the shift. `
              : ''}
            The shift becomes Confirmed, related incidents are resolved and the change is recorded in the Activity Log.
          </span>
          <span className="block font-medium text-foreground">
            Score {candidate.totalScore.toFixed(1)} · {candidate.familiarity} · est.{' '}
            {formatKm(candidate.travel.trip.estimatedRoadKm)} /{' '}
            {formatCurrency(candidate.travel.trip.estimatedCost, currency)}
          </span>
        </span>
      }
      confirmLabel="Assign replacement"
      onConfirm={() => {
        const outcome = assignReplacement(shift.id, candidate.employee.id)
        if (outcome.ok) {
          toast.success(`${candidate.employee.fullName} assigned`, {
            description: `${location.name}, ${formatDate(shift.date)} ${shift.startTime}–${shift.endTime} is now Confirmed.`,
          })
          onAssigned(outcome.value)
        } else {
          toast.error('Replacement not assigned', { description: outcome.errors.join(' ') })
        }
      }}
    />
  )
}

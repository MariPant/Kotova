import { Check } from 'lucide-react'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { NativeSelect } from '@/components/common/FormField'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { SORT_MODES, type Candidate, type SortMode } from '@/services/replacementService'
import { formatCurrency, formatHours, formatKm } from '@/utils/formatUtils'
import { FamiliarityBadge } from './FamiliarityBadge'

interface CandidateTableProps {
  candidates: Candidate[]
  sortMode: SortMode
  onSortChange: (mode: SortMode) => void
  selectedId: string | null
  onSelect: (id: string) => void
  recommendedId: string | null
  currency: string
}

/** Comparison table: Employee | Distance | Travel Cost | Availability | Skills | Customer Familiarity | Score */
export function CandidateTable({
  candidates,
  sortMode,
  onSortChange,
  selectedId,
  onSelect,
  recommendedId,
  currency,
}: CandidateTableProps) {
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-primary">
          Eligible candidates <span className="font-normal text-muted-foreground">({candidates.length})</span>
        </h2>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Sort by
          <NativeSelect className="w-52" value={sortMode} onChange={(e) => onSortChange(e.target.value as SortMode)}>
            {SORT_MODES.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </NativeSelect>
        </label>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table aria-label="Candidate comparison">
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead className="text-right">Distance</TableHead>
              <TableHead className="text-right">Travel cost</TableHead>
              <TableHead>Availability</TableHead>
              <TableHead>Skills</TableHead>
              <TableHead>Customer familiarity</TableHead>
              <TableHead className="text-right">Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {candidates.map((c) => {
              const selected = c.employee.id === selectedId
              return (
                <TableRow
                  key={c.employee.id}
                  aria-selected={selected}
                  onClick={() => onSelect(c.employee.id)}
                  className={cn('cursor-pointer', selected && 'bg-secondary-soft/70 hover:bg-secondary-soft/70')}
                >
                  <TableCell>
                    <button
                      type="button"
                      className="flex items-center gap-3 text-left"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelect(c.employee.id)
                      }}
                    >
                      <EmployeeAvatar name={c.employee.fullName} size="sm" />
                      <span>
                        <span className="block font-semibold text-primary">{c.employee.fullName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {c.employee.id === recommendedId
                            ? 'Recommended'
                            : c.isCurrentAssignee
                              ? 'Currently assigned'
                              : c.employee.homeArea}
                        </span>
                      </span>
                    </button>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatKm(c.travel.trip.estimatedRoadKm)}
                    <span className="block text-xs text-muted-foreground">
                      {c.travel.origin.kind === 'home' ? 'from home' : 'from prev. shift'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatCurrency(c.travel.trip.estimatedCost, currency)}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-sm text-success-strong">
                      <Check aria-hidden="true" className="size-3.5" /> Full shift
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {formatHours(c.weeklyHoursBefore)} / {formatHours(c.employee.maxWeeklyHours)} this week
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-sm text-success-strong">
                      <Check aria-hidden="true" className="size-3.5" /> All required
                    </span>
                    {c.extraSkills.length > 0 && (
                      <span className="block text-xs text-muted-foreground">+{c.extraSkills.join(', ')}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <FamiliarityBadge level={c.familiarity} />
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="font-heading text-lg font-extrabold text-primary tabular-nums">
                      {c.totalScore.toFixed(1)}
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Distances are estimates: straight-line distance × road multiplier (not actual routes). Click a row to see the
        full explanation.
      </p>
    </div>
  )
}

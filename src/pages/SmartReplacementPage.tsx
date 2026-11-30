import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import { ArrowLeft, CalendarCheck, CheckCircle2, Sparkles, Star, TriangleAlert } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { ShiftRow } from '@/components/common/ShiftRow'
import { Chip, PriorityBadge, ShiftStatusBadge } from '@/components/common/StatusBadge'
import { AssignReplacementButton } from '@/components/smart-replacement/AssignReplacementButton'
import { CandidateDetails } from '@/components/smart-replacement/CandidateDetails'
import { CandidateTable } from '@/components/smart-replacement/CandidateTable'
import { RejectedCandidates } from '@/components/smart-replacement/RejectedCandidates'
import { ReplacementMap } from '@/components/map/ReplacementMap'
import { Button } from '@/components/ui/button'
import { useNow } from '@/hooks/useNow'
import { byDateTime, findAbsenceOn } from '@/services/employeeService'
import { findReplacementCandidates, sortCandidates, type Candidate, type SortMode } from '@/services/replacementService'
import { selectData, useAppStore } from '@/store/useAppStore'
import { combineDateTime, formatDate } from '@/utils/dateUtils'
import { formatCurrency, formatKm } from '@/utils/formatUtils'

export function SmartReplacementPage() {
  const { shiftId } = useParams()
  return shiftId ? <ReplacementForShift key={shiftId} shiftId={shiftId} /> : <ShiftPicker />
}

/** /replacement — choose a shift that needs a cleaner. */
function ShiftPicker() {
  const now = useNow()
  const shifts = useAppStore((s) => s.shifts)
  const employees = useAppStore((s) => s.employees)
  const locations = useAppStore((s) => s.locations)
  const upcoming = shifts.filter((s) => combineDateTime(s.date, s.endTime) > now)
  const needsReplacement = upcoming.filter((s) => s.status === 'Needs Replacement').sort(byDateTime)
  const unassigned = upcoming.filter((s) => s.employeeId === null).sort(byDateTime)

  const list = (title: string, items: typeof shifts) => (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mb-3 text-base font-bold text-primary">
        {title} <span className="font-normal text-muted-foreground">({items.length})</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing here.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((s) => (
            <li key={s.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex-1">
                <ShiftRow
                  shift={s}
                  location={locations.find((l) => l.id === s.locationId)}
                  employee={employees.find((e) => e.id === s.employeeId)}
                />
              </div>
              <Button asChild>
                <Link to={`/replacement/${s.id}`}>
                  <Sparkles /> Find replacement
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  return (
    <>
      <PageHeader
        title="Smart Replacement"
        description="Find the most suitable cleaner while minimising travel costs and keeping customer continuity."
      />
      <div className="space-y-6">
        {list('Shifts that need a replacement', needsReplacement)}
        {list('Unassigned upcoming shifts', unassigned)}
      </div>
    </>
  )
}

/** /replacement/:shiftId — the candidate comparison. */
function ReplacementForShift({ shiftId }: { shiftId: string }) {
  const data = useAppStore(useShallow(selectData))
  const result = useMemo(() => findReplacementCandidates(shiftId, data), [shiftId, data])
  const [sortMode, setSortMode] = useState<SortMode>('Best Match')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [assigned, setAssigned] = useState<Candidate | null>(null)

  if (!result) {
    return (
      <EmptyState
        icon={TriangleAlert}
        title="Shift not found"
        description="It may have been deleted."
        action={
          <Button asChild>
            <Link to="/replacement">Back to Smart Replacement</Link>
          </Button>
        }
      />
    )
  }

  const { shift, location, regularCleaner, recommended } = result
  const absentEmployee = data.employees.find((e) => e.id === shift.employeeId)
  const absence = absentEmployee ? findAbsenceOn(absentEmployee, shift.date) : undefined
  const currentAssignee = shift.status !== 'Needs Replacement' ? absentEmployee : undefined
  const sorted = sortCandidates(result.candidates, sortMode)
  const selected = sorted.find((c) => c.employee.id === (selectedId ?? recommended?.employee.id)) ?? sorted[0]
  const { currency, scoringWeights } = data.settings

  return (
    <>
      <Link
        to="/replacement"
        className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:text-primary"
      >
        <ArrowLeft aria-hidden="true" className="size-4" /> All shifts needing a cleaner
      </Link>
      <PageHeader
        title="Smart Replacement"
        description="Hard requirements first, then a transparent score. You confirm the final choice."
      />

      {/* The shift */}
      <section aria-label="Shift to cover" className="mb-6 rounded-lg border bg-card p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">Shift to cover</p>
            <h2 className="mt-1 font-heading text-xl font-extrabold text-primary">{location.name}</h2>
            <p className="text-sm text-muted-foreground">
              {location.customerName} · {location.address}
            </p>
            <p className="mt-2 font-semibold">
              {formatDate(shift.date)} · {shift.startTime}–{shift.endTime}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <ShiftStatusBadge status={shift.status} />
              <PriorityBadge priority={shift.priority} />
              {shift.requiredSkills.map((s) => (
                <Chip key={s}>{s}</Chip>
              ))}
              {shift.requiredCertifications.map((c) => (
                <Chip key={c} className="bg-secondary-soft text-secondary">
                  {c}
                </Chip>
              ))}
            </div>
          </div>
          <div className="space-y-2 text-sm lg:max-w-sm">
            {shift.status === 'Needs Replacement' && absentEmployee && (
              <p className="rounded-md bg-danger/10 px-3 py-2 font-medium text-danger-strong">
                {absentEmployee.fullName} is unavailable{absence ? ` (${absence.type})` : ''}.
              </p>
            )}
            {currentAssignee && (
              <p className="rounded-md bg-secondary-soft px-3 py-2 text-secondary">
                Currently covered by <strong>{currentAssignee.fullName}</strong>. You can still compare alternatives.
              </p>
            )}
            {/* Kotova principle: check the regular cleaner first */}
            {regularCleaner ? (
              <p className="flex items-start gap-2 rounded-md border px-3 py-2">
                <Star aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-secondary" />
                <span>
                  Regular cleaner: <strong>{regularCleaner.employee.fullName}</strong> —{' '}
                  {regularCleaner.available ? (
                    <span className="font-semibold text-success-strong">
                      available, recommended first to keep continuity.
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      not available. {regularCleaner.issues[0]?.message} Searching for alternatives.
                    </span>
                  )}
                </span>
              </p>
            ) : (
              <p className="rounded-md border px-3 py-2 text-muted-foreground">
                One-off customer — no regular cleaner.
              </p>
            )}
          </div>
        </div>
      </section>

      {assigned && (
        <div
          role="status"
          className="mb-6 flex flex-col gap-3 rounded-lg border border-success/40 bg-success/10 p-4 sm:flex-row sm:items-center"
        >
          <CheckCircle2 aria-hidden="true" className="size-6 shrink-0 text-success-strong" />
          <p className="flex-1 text-sm">
            <strong>{assigned.employee.fullName}</strong> now covers this shift. The schedule, incident, dashboard and
            Activity Log were updated.
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link to={`/schedule?view=day&date=${shift.date}&shift=${shift.id}`}>
                <CalendarCheck /> View in schedule
              </Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/activity">Activity Log</Link>
            </Button>
          </div>
        </div>
      )}

      {result.candidates.length === 0 ? (
        <EmptyState
          icon={TriangleAlert}
          title="No eligible candidates"
          description="Nobody meets all hard requirements. See the reasons below — e.g. adjust the shift time or required skills."
        />
      ) : (
        <>
          {recommended && !assigned && shift.status === 'Needs Replacement' && (
            <section
              aria-label="Recommendation"
              className="mb-6 flex flex-col gap-4 rounded-lg border-2 border-secondary bg-card p-4 sm:flex-row sm:items-center"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-white">
                <Sparkles aria-hidden="true" className="size-5" />
              </span>
              <div className="flex-1">
                <p className="text-xs font-bold tracking-wide text-secondary uppercase">Recommended replacement</p>
                <p className="font-heading text-lg font-extrabold text-primary">
                  {recommended.employee.fullName} · {recommended.totalScore.toFixed(1)} points
                </p>
                <p className="text-sm text-muted-foreground">
                  {recommended.familiarity} · est. {formatKm(recommended.travel.trip.estimatedRoadKm)} from{' '}
                  {recommended.travel.origin.kind === 'home' ? 'home' : 'previous shift'} ·{' '}
                  {formatCurrency(recommended.travel.trip.estimatedCost, currency)}
                </p>
              </div>
              <AssignReplacementButton candidate={recommended} result={result} onAssigned={setAssigned} />
            </section>
          )}

          <div className="mb-8 space-y-6">
            <CandidateTable
              candidates={sorted}
              sortMode={sortMode}
              onSortChange={setSortMode}
              selectedId={selected?.employee.id ?? null}
              onSelect={setSelectedId}
              recommendedId={recommended?.employee.id ?? null}
              currency={currency}
            />
            <section aria-label="Map" className="rounded-lg border bg-card p-4">
              <h2 className="mb-3 text-base font-bold text-primary">
                Map{selected ? ` — ${selected.employee.fullName}’s estimated journey` : ''}
              </h2>
              <ReplacementMap location={location} candidates={sorted} selected={selected} onSelect={setSelectedId} />
            </section>
            {selected && (
              <div>
                <CandidateDetails
                  candidate={selected}
                  result={result}
                  isRecommended={selected.employee.id === recommended?.employee.id}
                  weights={scoringWeights}
                  currency={currency}
                  onAssigned={setAssigned}
                />
              </div>
            )}
          </div>
        </>
      )}

      <RejectedCandidates rejected={result.rejected} />
    </>
  )
}

import { useState } from 'react'
import { Pencil, Thermometer, Trash2, UserX } from 'lucide-react'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import { ShiftRow } from '@/components/common/ShiftRow'
import { Chip, EmployeeStatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useNow } from '@/hooks/useNow'
import {
  getEmployeeStatus,
  getPreviousAssignments,
  getUpcomingAssignments,
  getWeeklyHours,
} from '@/services/employeeService'
import { useAppStore } from '@/store/useAppStore'
import { WEEKDAYS, type AbsenceType, type Employee } from '@/types'
import { formatDate, toDateKey } from '@/utils/dateUtils'
import { formatHours } from '@/utils/formatUtils'
import { AbsenceDialog } from './AbsenceDialog'
import { EmployeeFormDialog } from './EmployeeFormDialog'

interface EmployeeDetailsSheetProps {
  employeeId: string | null
  onClose: () => void
}

export function EmployeeDetailsSheet({ employeeId, onClose }: EmployeeDetailsSheetProps) {
  const employee = useAppStore((s) => s.employees.find((e) => e.id === employeeId))
  return (
    <Sheet open={employee !== undefined} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto bg-card sm:max-w-xl">
        {employee && <EmployeeDetails employee={employee} />}
      </SheetContent>
    </Sheet>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

function EmployeeDetails({ employee }: { employee: Employee }) {
  const now = useNow()
  const shifts = useAppStore((s) => s.shifts)
  const locations = useAppStore((s) => s.locations)
  const removeAbsence = useAppStore((s) => s.removeAbsence)
  const [editOpen, setEditOpen] = useState(false)
  const [absenceType, setAbsenceType] = useState<AbsenceType | null>(null)

  const today = toDateKey(now)
  const status = getEmployeeStatus(employee, shifts, now)
  const weekHours = getWeeklyHours(employee.id, shifts, today)
  const upcoming = getUpcomingAssignments(employee.id, shifts, now)
  const previous = getPreviousAssignments(employee.id, shifts)
  const locationOf = (id: string) => locations.find((l) => l.id === id)
  const currentAbsences = employee.absences.filter((a) => a.to >= today)

  return (
    <>
      <SheetHeader className="border-b pb-4">
        <div className="flex items-center gap-4">
          <EmployeeAvatar name={employee.fullName} size="lg" />
          <div className="min-w-0">
            <SheetTitle className="text-xl text-primary">{employee.fullName}</SheetTitle>
            <SheetDescription>
              {employee.homeAddress} · {employee.homeArea}
            </SheetDescription>
            <div className="mt-2 flex flex-wrap gap-2">
              <EmployeeStatusBadge status={status} />
              {!employee.active && <Chip>Inactive</Chip>}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil /> Edit
          </Button>
          <Button size="sm" variant="outline" onClick={() => setAbsenceType('Sick Leave')}>
            <Thermometer /> Mark as sick
          </Button>
          <Button size="sm" variant="outline" onClick={() => setAbsenceType('On Vacation')}>
            <UserX /> Register absence
          </Button>
        </div>
      </SheetHeader>

      <div className="space-y-6 px-4 pb-8">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-md bg-muted p-3">
            <p className="font-heading text-xl font-extrabold text-primary">
              {formatHours(weekHours)}{' '}
              <span className="text-sm font-semibold text-muted-foreground">
                / {formatHours(employee.maxWeeklyHours)}
              </span>
            </p>
            <p className="text-xs text-muted-foreground">This week</p>
          </div>
          <div className="rounded-md bg-muted p-3">
            <p className="font-heading text-xl font-extrabold text-primary">{upcoming.length}</p>
            <p className="text-xs text-muted-foreground">Upcoming shifts</p>
          </div>
          <div className="rounded-md bg-muted p-3">
            <p className="font-heading text-xl font-extrabold text-primary">{previous.length}</p>
            <p className="text-xs text-muted-foreground">Completed shifts</p>
          </div>
        </div>

        <Section title="Skills">
          <div className="flex flex-wrap gap-1.5">
            {employee.skills.map((s) => (
              <Chip key={s}>{s}</Chip>
            ))}
          </div>
        </Section>
        <Section title="Certifications">
          <div className="flex flex-wrap gap-1.5">
            {employee.certifications.length ? (
              employee.certifications.map((c) => <Chip key={c}>{c}</Chip>)
            ) : (
              <p className="text-sm text-muted-foreground">None</p>
            )}
          </div>
        </Section>
        <Section title="Preferred work areas">
          <div className="flex flex-wrap gap-1.5">
            {employee.preferredAreas.length ? (
              employee.preferredAreas.map((a) => <Chip key={a}>{a}</Chip>)
            ) : (
              <p className="text-sm text-muted-foreground">No preference</p>
            )}
          </div>
        </Section>

        <Section title="Weekly availability">
          <dl className="grid grid-cols-7 gap-1 text-center text-xs">
            {WEEKDAYS.map((d) => {
              const range = employee.availability[d]
              return (
                <div
                  key={d}
                  className={range ? 'rounded bg-secondary-soft p-1.5' : 'rounded bg-muted p-1.5 text-muted-foreground'}
                >
                  <dt className="font-semibold capitalize">{d}</dt>
                  <dd className="tabular-nums">{range ? `${range.start}–${range.end}` : 'Off'}</dd>
                </div>
              )
            })}
          </dl>
        </Section>

        <Section title="Absences">
          {currentAbsences.length === 0 ? (
            <p className="text-sm text-muted-foreground">No current or upcoming absences.</p>
          ) : (
            <ul className="space-y-2">
              {currentAbsences.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
                  <div>
                    <p className="font-semibold">{a.type}</p>
                    <p className="text-muted-foreground">
                      {formatDate(a.from)}–{formatDate(a.to)}
                      {a.note ? ` · ${a.note}` : ''}
                    </p>
                  </div>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Remove ${a.type} ${formatDate(a.from)}`}
                    onClick={() => removeAbsence(employee.id, a.id)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Upcoming schedule">
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming shifts.</p>
          ) : (
            <div className="space-y-2">
              {upcoming.map((s) => (
                <ShiftRow key={s.id} shift={s} location={locationOf(s.locationId)} showEmployee={false} />
              ))}
            </div>
          )}
        </Section>

        <Section title="Previous assignments">
          {previous.length === 0 ? (
            <p className="text-sm text-muted-foreground">No completed shifts yet.</p>
          ) : (
            <div className="space-y-2">
              {previous.slice(0, 8).map((s) => (
                <ShiftRow key={s.id} shift={s} location={locationOf(s.locationId)} showEmployee={false} />
              ))}
            </div>
          )}
        </Section>
      </div>

      <EmployeeFormDialog open={editOpen} onOpenChange={setEditOpen} employee={employee} />
      {absenceType && (
        <AbsenceDialog
          employee={employee}
          open
          defaultType={absenceType}
          onOpenChange={(open) => !open && setAbsenceType(null)}
        />
      )}
    </>
  )
}

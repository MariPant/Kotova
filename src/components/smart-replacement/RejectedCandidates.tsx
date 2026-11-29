import { XCircle } from 'lucide-react'
import { EmployeeAvatar } from '@/components/common/EmployeeAvatar'
import type { RejectedCandidate } from '@/services/replacementService'

/** Employees that fail a hard requirement. Shown separately with the exact reason, never as eligible. */
export function RejectedCandidates({ rejected }: { rejected: RejectedCandidate[] }) {
  return (
    <section aria-label="Rejected candidates">
      <h2 className="mb-3 text-base font-bold text-primary">
        Rejected candidates <span className="font-normal text-muted-foreground">({rejected.length})</span>
      </h2>
      {rejected.length === 0 ? (
        <p className="text-sm text-muted-foreground">Every active employee meets the requirements.</p>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {rejected.map(({ employee, issues }) => (
            <li key={employee.id} className="flex gap-3 rounded-lg border bg-card p-3">
              <EmployeeAvatar name={employee.fullName} size="sm" className="opacity-60" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{employee.fullName}</p>
                <ul className="mt-1 space-y-1">
                  {issues.map((issue) => (
                    <li
                      key={issue.code + issue.message}
                      className="flex items-start gap-1.5 text-xs text-danger-strong"
                    >
                      <XCircle aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                      {issue.message}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

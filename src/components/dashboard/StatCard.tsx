import { Link } from 'react-router'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: number
  icon: LucideIcon
  to: string
  /** Highlights the tile when the number needs attention (e.g. unassigned shifts > 0). */
  attention?: boolean
  hint?: string
}

/** A single headline number. Not a chart: one value is best shown as a number. */
export function StatCard({ label, value, icon: Icon, to, attention, hint }: StatCardProps) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex flex-col rounded-lg border bg-card p-4 transition-colors hover:border-secondary/40',
        attention && 'border-danger/40',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        <span
          className={cn(
            'flex size-8 items-center justify-center rounded-md',
            attention ? 'bg-danger/10' : 'bg-secondary-soft',
          )}
        >
          <Icon aria-hidden="true" className={cn('size-4', attention ? 'text-danger-strong' : 'text-secondary')} />
        </span>
      </div>
      <p className="mt-2 font-heading text-3xl font-extrabold text-primary tabular-nums">{value}</p>
      {hint && (
        <p className={cn('mt-0.5 text-xs', attention ? 'font-semibold text-danger-strong' : 'text-muted-foreground')}>
          {hint}
        </p>
      )}
    </Link>
  )
}

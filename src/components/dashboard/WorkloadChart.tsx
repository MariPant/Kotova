import { AlertTriangle } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { WorkloadRow } from '@/services/dashboardService'
import { formatHours } from '@/utils/formatUtils'

const NEAR_LIMIT = 0.9

/**
 * Horizontal bar chart: scheduled hours per employee this week.
 * One series -> one brand hue, no legend (the panel title names it).
 * The thin vertical tick on each track is that employee's weekly limit.
 * Values are also printed as text, so the chart doubles as its own table.
 */
export function WorkloadChart({ rows }: { rows: WorkloadRow[] }) {
  const scaleMax = Math.max(40, ...rows.map((r) => Math.max(r.hours, r.maxHours)))
  const ticks = [0, 10, 20, 30, 40].filter((t) => t <= scaleMax)
  const pct = (hours: number) => `${(hours / scaleMax) * 100}%`

  return (
    <div>
      <div
        className="mb-1 grid grid-cols-[8.5rem_1fr_5.5rem] gap-3 text-[11px] text-muted-foreground"
        aria-hidden="true"
      >
        <span />
        <div className="relative h-4">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap tabular-nums" style={{ left: pct(t) }}>
              {t} h
            </span>
          ))}
        </div>
        <span />
      </div>
      <ul className="space-y-1.5">
        {rows.map(({ employee, hours, maxHours }) => {
          const nearLimit = hours >= maxHours * NEAR_LIMIT
          return (
            <li key={employee.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className="grid cursor-default grid-cols-[8.5rem_1fr_5.5rem] items-center gap-3 rounded px-0.5 py-0.5 hover:bg-muted/70"
                    tabIndex={0}
                  >
                    <span className="truncate text-sm">{employee.fullName}</span>
                    <div className="relative h-3 rounded-sm bg-muted">
                      {/* Recessive grid lines */}
                      {ticks.slice(1).map((t) => (
                        <span
                          key={t}
                          aria-hidden="true"
                          className="absolute inset-y-0 w-px bg-border"
                          style={{ left: pct(t) }}
                        />
                      ))}
                      {/* Bar: anchored to the baseline, rounded data end */}
                      <div
                        className="absolute inset-y-0 left-0 rounded-r-[4px] bg-secondary"
                        style={{ width: pct(hours) }}
                      />
                      {/* Weekly limit marker */}
                      <span
                        aria-hidden="true"
                        className="absolute -inset-y-0.5 w-0.5 rounded bg-primary"
                        style={{ left: pct(maxHours) }}
                      />
                    </div>
                    <span className="flex items-center justify-end gap-1 text-sm tabular-nums">
                      {nearLimit && (
                        <AlertTriangle aria-label="Near weekly limit" className="size-3.5 text-warning-strong" />
                      )}
                      {formatHours(hours)}
                      <span className="text-muted-foreground">/ {maxHours}</span>
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top">
                  {employee.fullName}: {formatHours(hours)} scheduled of {formatHours(maxHours)} (
                  {Math.round((hours / maxHours) * 100)} %)
                  {nearLimit ? ' — near the weekly limit' : ''}
                </TooltipContent>
              </Tooltip>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <span aria-hidden="true" className="inline-block h-3 w-0.5 rounded bg-primary" /> weekly limit
        <AlertTriangle aria-hidden="true" className="ml-2 size-3.5 text-warning-strong" /> ≥ 90 % of limit
      </p>
    </div>
  )
}

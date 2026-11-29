import type { TravelOverview } from '@/services/dashboardService'
import type { Location } from '@/types'
import { formatDate } from '@/utils/dateUtils'
import { formatCurrency, formatKm } from '@/utils/formatUtils'

interface TravelCostOverviewProps {
  overview: TravelOverview
  locationOf: (id: string) => Location | undefined
  currency: string
  multiplier: number
}

export function TravelCostOverview({ overview, locationOf, currency, multiplier }: TravelCostOverviewProps) {
  const tiles = [
    { label: 'Estimated travel cost', value: formatCurrency(overview.totalCost, currency) },
    { label: 'Estimated road distance', value: formatKm(overview.totalRoadKm) },
    { label: 'Average per shift', value: formatCurrency(overview.averageCost, currency) },
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-md bg-muted p-3">
            <p className="font-heading text-lg font-extrabold text-primary tabular-nums sm:text-xl">{t.value}</p>
            <p className="text-xs text-muted-foreground">{t.label}</p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Most expensive trips</h3>
        {overview.mostExpensive.length === 0 ? (
          <p className="text-sm text-muted-foreground">No assigned shifts this week.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="sr-only">
              <tr>
                <th>Shift</th>
                <th>Distance</th>
                <th>Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {overview.mostExpensive.map(({ shift, employee, fromLabel, travel }) => (
                <tr key={shift.id}>
                  <td className="py-2 pr-2">
                    <p className="font-medium">
                      {employee.fullName} → {locationOf(shift.locationId)?.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(shift.date)} · from {fromLabel}
                    </p>
                  </td>
                  <td className="py-2 text-right whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatKm(travel.estimatedRoadKm)}
                  </td>
                  <td className="py-2 pl-3 text-right font-semibold whitespace-nowrap tabular-nums">
                    {formatCurrency(travel.estimatedCost, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Estimates: straight-line distance × {multiplier}, from home or the previous shift that day. Not actual road
        routes.
      </p>
    </div>
  )
}

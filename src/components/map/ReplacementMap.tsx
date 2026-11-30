import { CircleMarker, Polyline, Tooltip } from 'react-leaflet'
import { getBounds, getCandidateJourney } from '@/services/mapService'
import type { Candidate } from '@/services/replacementService'
import type { Location } from '@/types'
import { formatKm } from '@/utils/formatUtils'
import { BaseMap } from './BaseMap'
import { MapLegend } from './MapLegend'

interface ReplacementMapProps {
  location: Location
  candidates: Candidate[]
  selected: Candidate | undefined
  onSelect: (employeeId: string) => void
}

/**
 * Smart Replacement map: the shift location, where each eligible candidate would start from,
 * and the selected candidate's journey (start -> shift -> next shift that day).
 */
export function ReplacementMap({ location, candidates, selected, onSelect }: ReplacementMapProps) {
  const journey = selected ? getCandidateJourney(selected, location) : []
  // Zoom to the selected candidate's journey; the other start points stay visible when they are in view.
  const bounds = getBounds([location.coordinates, ...journey.flatMap((leg) => [leg.from, leg.to])], 0.02)!
  const nextStop = journey[1]

  return (
    <>
      <BaseMap bounds={bounds} ariaLabel="Replacement map" className="h-80">
        {journey.map((leg, index) => (
          <Polyline
            key={`${leg.fromLabel}-${leg.toLabel}`}
            className={index === 0 ? 'map-journey' : 'map-journey-next'}
            positions={[
              [leg.from.lat, leg.from.lng],
              [leg.to.lat, leg.to.lng],
            ]}
            pathOptions={{ weight: 3 }}
          >
            <Tooltip sticky>
              {leg.fromLabel} → {leg.toLabel}: est. {formatKm(leg.estimatedRoadKm)}, ~{leg.estimatedMinutes} min
            </Tooltip>
          </Polyline>
        ))}

        {candidates.map((c) => {
          const isSelected = c.employee.id === selected?.employee.id
          return (
            <CircleMarker
              // Leaflet reads className only when a marker is created -> new key when the selection changes.
              key={`${c.employee.id}-${isSelected}`}
              center={[c.travel.origin.coordinates.lat, c.travel.origin.coordinates.lng]}
              radius={isSelected ? 9 : 7}
              className={isSelected ? 'map-candidate-selected' : 'map-candidate'}
              pathOptions={{ weight: 2, fillOpacity: 1 }}
              eventHandlers={{ click: () => onSelect(c.employee.id) }}
            >
              <Tooltip>
                <strong>{c.employee.fullName}</strong> · {c.totalScore.toFixed(1)} points
                <br />
                Starts from: {c.travel.origin.label}
                <br />
                est. {formatKm(c.travel.trip.estimatedRoadKm)} to the shift
              </Tooltip>
            </CircleMarker>
          )
        })}

        {nextStop && (
          <CircleMarker
            key={nextStop.toLabel}
            center={[nextStop.to.lat, nextStop.to.lng]}
            radius={6}
            className="map-next"
            pathOptions={{ weight: 2, fillOpacity: 1 }}
          >
            <Tooltip>{nextStop.toLabel}</Tooltip>
          </CircleMarker>
        )}

        <CircleMarker
          center={[location.coordinates.lat, location.coordinates.lng]}
          radius={11}
          className="map-target"
          pathOptions={{ weight: 3, fillOpacity: 1 }}
        >
          <Tooltip permanent direction="top" offset={[0, -10]}>
            {location.name}
          </Tooltip>
        </CircleMarker>
      </BaseMap>
      <MapLegend
        items={[
          { label: 'Shift location', swatch: 'size-3.5 rounded-full bg-danger' },
          {
            label: 'Candidate start point (home or previous shift)',
            swatch: 'size-3 rounded-full border-2 border-secondary bg-secondary-soft',
          },
          { label: 'Selected candidate', swatch: 'size-3 rounded-full bg-secondary' },
          {
            label: 'Estimated journey (straight line)',
            swatch: 'h-0 w-5 border-t-[3px] border-dashed border-secondary',
          },
          ...(nextStop ? [{ label: 'Next shift that day', swatch: 'size-2.5 rounded-full bg-muted-foreground' }] : []),
        ]}
      />
      <p className="mt-2 text-xs text-muted-foreground">
        Lines connect points directly. Distances are estimates (straight line × road multiplier), not real road routes.
        Click a start point to select that candidate.
      </p>
    </>
  )
}

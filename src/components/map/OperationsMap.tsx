import { useMemo, useState } from 'react'
import { CircleMarker, Tooltip } from 'react-leaflet'
import { useNow } from '@/hooks/useNow'
import { getBounds, getOperationsMapPoints, type MapPoint, type MapPointKind } from '@/services/mapService'
import type { AppData } from '@/types'
import { BaseMap } from './BaseMap'
import { MapLegend } from './MapLegend'

const STYLE: Record<MapPointKind, { radius: number; className: string; weight: number }> = {
  location: { radius: 8, className: 'map-location', weight: 2 },
  home: { radius: 5, className: 'map-home', weight: 1.5 },
  working: { radius: 13, className: 'map-working', weight: 3 },
}

/** Dashboard map: customer locations, employee homes and who is working where right now. */
export function OperationsMap({ data }: { data: AppData }) {
  const now = useNow()
  const points = useMemo(() => getOperationsMapPoints(data, now), [data, now])
  const [visible, setVisible] = useState<Record<MapPointKind, boolean>>({ location: true, home: true, working: true })
  const bounds = getBounds(points.map((p) => p.coordinates))
  if (!bounds) return <p className="text-sm text-muted-foreground">Nothing to show on the map.</p>

  const count = (kind: MapPointKind, filter: (p: MapPoint) => boolean = () => true) =>
    points.filter((p) => p.kind === kind && filter(p)).length
  const toggle = (kind: MapPointKind) => () => setVisible((v) => ({ ...v, [kind]: !v[kind] }))

  return (
    <>
      <BaseMap bounds={bounds} ariaLabel="Operations map" className="h-96">
        {points
          .filter((p) => visible[p.kind])
          .map((p) => {
            const style = STYLE[p.kind]
            const className = p.attention ? 'map-location-attention' : style.className
            return (
              <CircleMarker
                key={p.id}
                center={[p.coordinates.lat, p.coordinates.lng]}
                radius={style.radius}
                className={className}
                pathOptions={{ weight: style.weight, fillOpacity: 1 }}
              >
                <Tooltip>
                  <strong>{p.label}</strong>
                  <br />
                  {p.detail}
                  {p.attention && (
                    <>
                      <br />
                      Listed in Urgent Issues
                    </>
                  )}
                </Tooltip>
              </CircleMarker>
            )
          })}
      </BaseMap>
      <MapLegend
        items={[
          {
            label: 'Customer location',
            swatch: 'size-3 rounded-full bg-primary',
            count: count('location'),
            visible: visible.location,
            onToggle: toggle('location'),
          },
          {
            label: 'Needs attention',
            swatch: 'size-3 rounded-full bg-danger',
            count: count('location', (p) => p.attention === true),
          },
          {
            label: 'Employee home',
            swatch: 'size-2.5 rounded-full bg-secondary',
            count: count('home'),
            visible: visible.home,
            onToggle: toggle('home'),
          },
          {
            label: 'Working now',
            swatch: 'size-3.5 rounded-full border-[3px] border-success',
            count: count('working'),
            visible: visible.working,
            onToggle: toggle('working'),
          },
        ]}
      />
    </>
  )
}

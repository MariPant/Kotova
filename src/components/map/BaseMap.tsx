import { Component, useEffect, useState, type ReactNode } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import { MapPinOff, WifiOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import './map.css'

type Bounds = [[number, number], [number, number]]

interface BaseMapProps {
  bounds: Bounds
  ariaLabel: string
  children: ReactNode
  className?: string
}

/**
 * Shared Leaflet map with free OpenStreetMap tiles (no API key, no paid service).
 * - If tiles fail to load (offline, blocked), a notice is shown; markers and lines still work.
 * - If the map itself cannot be created, the error boundary shows a fallback and the rest of the page keeps working.
 */
export function BaseMap({ bounds, ariaLabel, children, className }: BaseMapProps) {
  const [tilesFailed, setTilesFailed] = useState(false)
  return (
    <MapErrorBoundary>
      {/* `isolate` keeps Leaflet's high z-indexes below dialogs and sheets. */}
      <div
        role="region"
        aria-label={ariaLabel}
        className={cn('relative isolate overflow-hidden rounded-md border', className)}
      >
        <MapContainer bounds={bounds} scrollWheelZoom={false} className="size-full">
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            maxZoom={19}
            eventHandlers={{ tileerror: () => setTilesFailed(true) }}
          />
          <FitBounds bounds={bounds} />
          {children}
        </MapContainer>
        {tilesFailed && (
          <p className="absolute top-2 left-1/2 z-[1000] flex -translate-x-1/2 items-center gap-1.5 rounded-md bg-card px-3 py-1.5 text-xs shadow">
            <WifiOff aria-hidden="true" className="size-3.5 text-warning-strong" />
            Map background unavailable — markers and estimates still work.
          </p>
        )}
      </div>
    </MapErrorBoundary>
  )
}

/** Re-fits the view when the set of points changes (MapContainer only uses `bounds` on first render). */
function FitBounds({ bounds }: { bounds: Bounds }) {
  const map = useMap()
  const key = bounds.flat().join(',')
  useEffect(() => {
    map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 })
  }, [map, key]) // `key` stands for `bounds`: a new array with the same corners must not re-fit
  return null
}

class MapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-md border bg-muted text-sm text-muted-foreground">
        <MapPinOff aria-hidden="true" className="size-5" />
        The map could not be displayed. All other information on this page is still correct.
      </div>
    )
  }
}

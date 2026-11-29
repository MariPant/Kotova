import type { Area, Coordinates } from '@/types'

/** Approximate centre of each municipality. Used as a default when a new address has no coordinates yet. */
export const AREA_CENTERS: Record<Area, Coordinates> = {
  Helsinki: { lat: 60.1699, lng: 24.9384 },
  Espoo: { lat: 60.2055, lng: 24.6559 },
  Vantaa: { lat: 60.2934, lng: 25.0378 },
  Kauniainen: { lat: 60.2108, lng: 24.7286 },
  Kerava: { lat: 60.4034, lng: 25.105 },
  Tuusula: { lat: 60.4033, lng: 25.0261 },
  Järvenpää: { lat: 60.4737, lng: 25.0899 },
  Nurmijärvi: { lat: 60.4641, lng: 24.8073 },
}

/** Rough bounding box of the operating area, used to validate coordinates in forms. */
export const SERVICE_AREA_BOUNDS = { minLat: 59.9, maxLat: 60.8, minLng: 24.3, maxLng: 25.6 }

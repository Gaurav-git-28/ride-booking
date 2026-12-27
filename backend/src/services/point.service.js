import { distanceKm } from './route.service.js'

const CITY_CENTRE = [80.3319, 26.4499]
const SERVICE_RADIUS_KM = 30

// Returns [lng, lat] as numbers, or null if it isn't a usable point.
export function parsePoint(value) {
  if (!Array.isArray(value) || value.length !== 2) return null
  const [lng, lat] = value
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null
  if (Math.abs(lng) > 180 || Math.abs(lat) > 90) return null
  return [lng, lat]
}

export const inServiceArea = (point) => distanceKm(CITY_CENTRE, point) <= SERVICE_RADIUS_KM

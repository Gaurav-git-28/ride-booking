const OSRM_URL = process.env.OSRM_URL ?? 'https://router.project-osrm.org'
const EARTH_KM = 6371
const toRad = (deg) => (deg * Math.PI) / 180

// Haversine distance between two [lng, lat] points
export function distanceKm([lng1, lat1], [lng2, lat2]) {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_KM * Math.asin(Math.sqrt(a))
}

const round1 = (n) => Math.round(n * 10) / 10

async function roadRoute(from, to) {
  const url = `${OSRM_URL}/route/v1/driving/${from.join(',')};${to.join(',')}?overview=full&geometries=geojson`
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
  if (!res.ok) throw new Error(`OSRM returned ${res.status}`)
  const { routes } = await res.json()
  if (!routes?.length) throw new Error('OSRM found no route')

  const [route] = routes
  return {
    path: route.geometry.coordinates,
    distanceKm: round1(route.distance / 1000),
    // OSRM assumes empty roads, city traffic takes about twice as long
    durationMin: Math.ceil((route.duration / 60) * 2),
  }
}

export async function getRoute(from, to) {
  if (OSRM_URL) {
    try {
      return await roadRoute(from, to)
    } catch (err) {
      console.warn('Routing failed, using straight line distance:', err.message)
    }
  }
  const km = round1(distanceKm(from, to) * 1.3)
  return { path: [from, to], distanceKm: km, durationMin: Math.ceil((km / 22) * 60) }
}

const toRad = (deg) => (deg * Math.PI) / 180

// Points are [lng, lat], same as the API. Good enough over a few kilometres.
export function distanceKm([lng1, lat1], [lng2, lat2]) {
  const x = toRad(lng2 - lng1) * Math.cos(toRad((lat1 + lat2) / 2))
  const y = toRad(lat2 - lat1)
  return Math.hypot(x, y) * 6371
}

export const pathLength = (path) =>
  path.slice(1).reduce((sum, point, i) => sum + distanceKm(path[i], point), 0)

// The point that is `km` along the path
export function pointAlong(path, km) {
  let left = km
  for (let i = 1; i < path.length; i++) {
    const [from, to] = [path[i - 1], path[i]]
    const step = distanceKm(from, to)
    if (left < step) {
      const t = left / step
      return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    }
    left -= step
  }
  return path.at(-1)
}

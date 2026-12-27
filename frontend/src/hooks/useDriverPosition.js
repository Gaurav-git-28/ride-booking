import { useEffect, useRef, useState } from 'react'
import { distanceKm, pathLength, pointAlong } from '../lib/geo'

const GPS_EVERY_MS = 3000
const DEMO_EVERY_MS = 1000
const DEMO_STEPS = 40

// Follows the phone's GPS, or drives the car along the route by itself in demo mode.
export function useDriverPosition({ enabled, demo, ride, start, onMove }) {
  const [position, setPosition] = useState(start)
  const [error, setError] = useState('')
  const latest = useRef(start)
  const onMoveRef = useRef(onMove)

  useEffect(() => {
    onMoveRef.current = onMove
  })

  const { _id: rideId, status } = ride ?? {}
  const rideRef = useRef(ride)
  useEffect(() => {
    rideRef.current = ride
  }, [ride])

  useEffect(() => {
    if (!enabled) return
    const moveTo = (point) => {
      latest.current = point
      setPosition(point)
      onMoveRef.current(point)
    }

    if (!demo) {
      let lastSent = 0
      const watch = navigator.geolocation.watchPosition(
        ({ coords }) => {
          setError('')
          if (Date.now() - lastSent < GPS_EVERY_MS) return
          lastSent = Date.now()
          moveTo([coords.longitude, coords.latitude])
        },
        () => setError('Location is off. Riders cannot see where you are.'),
        { enableHighAccuracy: true },
      )
      return () => navigator.geolocation.clearWatch(watch)
    }

    const current = rideRef.current
    let path = null
    if (status === 'ACCEPTED') path = [latest.current, current.pickup.coordinates]
    if (status === 'STARTED') path = current.route
    if (!path) return

    const total = pathLength(path)
    // after a refresh, carry on from where the car was instead of the start
    let done = status === 'STARTED' ? travelled(path, latest.current) : 0
    const timer = setInterval(() => {
      done = Math.min(total, done + total / DEMO_STEPS)
      moveTo(pointAlong(path, done))
      if (done >= total) clearInterval(timer)
    }, DEMO_EVERY_MS)
    return () => clearInterval(timer)
  }, [enabled, demo, rideId, status])

  const jumpTo = (point) => {
    latest.current = point
    setPosition(point)
  }

  return { position, jumpTo, error }
}

function travelled(path, point) {
  let nearest = 0
  path.forEach((p, i) => {
    if (distanceKm(p, point) < distanceKm(path[nearest], point)) nearest = i
  })
  return pathLength(path.slice(0, nearest + 1))
}

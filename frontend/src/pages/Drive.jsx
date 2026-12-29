import { useCallback, useEffect, useState } from 'react'
import DriverTrip from '../components/DriverTrip'
import RideMap from '../components/RideMap'
import Stops from '../components/Stops'
import { useActiveRide } from '../hooks/useActiveRide'
import { useAuth } from '../hooks/useAuth'
import { useDriverPosition } from '../hooks/useDriverPosition'
import api, { errorText } from '../lib/api'
import { rupees } from '../lib/format'

const NAVEEN_MARKET = [80.3455, 26.4741]

const getGpsPosition = () =>
  new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.longitude, coords.latitude]),
      () => reject(new Error('Allow location access to go online, or switch on demo GPS.')),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  })

export default function Drive() {
  const { user, setUser } = useAuth()
  const { driver } = user
  const [requests, setRequests] = useState([])
  const [demo, setDemo] = useState(() => localStorage.getItem('demoGps') === 'on')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadRequests = useCallback(
    () => api.get('/driver/requests').then((res) => setRequests(res.data.requests)).catch(() => {}),
    [],
  )

  const { ride, setRide, loading, connected, emit, clear } = useActiveRide({
    connect: loadRequests,
    'request:new': loadRequests,
    'request:closed': (id) => setRequests((list) => list.filter((r) => r._id !== id)),
  })

  const { position, jumpTo, error: gpsError } = useDriverPosition({
    enabled: driver.isOnline,
    demo,
    ride,
    start: driver.location ?? NAVEEN_MARKET,
    onMove: (point) => emit('driver:location', point),
  })

  // someone may have booked before we drove into range
  useEffect(() => {
    if (!driver.isOnline || ride) return
    const timer = setInterval(loadRequests, 15000)
    return () => clearInterval(timer)
  }, [driver.isOnline, ride, loadRequests])

  const run = async (action) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.isAxiosError ? errorText(err) : err.message)
    } finally {
      setBusy(false)
    }
  }

  const toggleOnline = () =>
    run(async () => {
      const isOnline = !driver.isOnline
      let coordinates
      if (isOnline) coordinates = demo ? position : await getGpsPosition()
      const res = await api.patch('/driver/status', { isOnline, coordinates })
      if (coordinates) jumpTo(coordinates)
      setUser({ ...user, driver: res.data.driver })
      if (isOnline) loadRequests()
      else setRequests([])
    })

  const accept = (id) =>
    run(async () => {
      const res = await api.patch(`/driver/rides/${id}/accept`)
      setRide(res.data.ride)
    })

  const handleDone = () => {
    clear()
    loadRequests()
  }

  const handleDemo = (e) => {
    setDemo(e.target.checked)
    localStorage.setItem('demoGps', e.target.checked ? 'on' : 'off')
  }

  if (loading) return null

  return (
    <main className="split">
      <div className="panel">
        {!connected && <p className="notice">Connection lost. Trying again.</p>}
        {driver.isOnline && gpsError && !demo && <p className="notice">{gpsError}</p>}

        {ride ? (
          <DriverTrip ride={ride} onUpdate={setRide} onDone={handleDone} />
        ) : (
          <section className="panel-body">
            <h1>{driver.isOnline ? 'You are online' : 'You are offline'}</h1>
            {driver.isVerified ? (
              <button
                type="button"
                className={driver.isOnline ? 'button' : 'button primary'}
                disabled={busy}
                onClick={toggleOnline}
              >
                {driver.isOnline ? 'Go offline' : 'Go online'}
              </button>
            ) : (
              <p>
                We are checking your details for <span className="plate">{driver.vehicleNumber}</span>.
                You can go online once an admin has verified you.
              </p>
            )}
            {error && <p className="error" role="alert">{error}</p>}

            {driver.isOnline && !requests.length && (
              <p className="muted">No requests near you right now. New ones show up here.</p>
            )}
            <ul className="requests">
              {requests.map((request) => (
                <li key={request._id}>
                  <Stops ride={request} />
                  <p className="fare-line">
                    <span>
                      {request.distanceKm} km trip, pickup {request.awayKm} km away
                    </span>
                    <b>{rupees(request.fare)}</b>
                  </p>
                  <button
                    type="button"
                    className="button primary"
                    disabled={busy}
                    onClick={() => accept(request._id)}
                  >
                    Accept
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <label className="demo-toggle">
          <input type="checkbox" checked={demo} onChange={handleDemo} />
          Demo GPS: move the car along the route by itself
        </label>
      </div>
      <RideMap
        pickup={ride?.pickup.coordinates}
        drop={ride?.drop.coordinates}
        path={ride?.route}
        driverAt={position}
      />
    </main>
  )
}

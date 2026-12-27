import { useState } from 'react'
import BookingForm from '../components/BookingForm'
import RideMap from '../components/RideMap'
import RiderTrip from '../components/RiderTrip'
import { useActiveRide } from '../hooks/useActiveRide'
import api, { errorText } from '../lib/api'

export default function BookRide() {
  const { ride, setRide, driverAt, loading, connected, clear } = useActiveRide()
  const [stops, setStops] = useState({ pickup: null, drop: null })
  const [picking, setPicking] = useState('pickup') // which field a map tap fills in
  const [estimate, setEstimate] = useState(null)
  const [estimateError, setEstimateError] = useState('')

  const setStop = async (field, place) => {
    const next = { ...stops, [field]: place }
    setStops(next)
    setEstimate(null)
    setEstimateError('')
    if (!next.drop) setPicking('drop')
    if (!next.pickup || !next.drop) return

    try {
      const res = await api.post('/rides/estimate', next)
      setEstimate({ ...res.data, for: next })
    } catch (err) {
      setEstimateError(errorText(err))
    }
  }

  // Ignore an estimate that came back after the stops were changed again.
  const current =
    estimate?.for.pickup === stops.pickup && estimate?.for.drop === stops.drop ? estimate : null

  const handleDone = () => {
    clear()
    setStops({ pickup: null, drop: null })
    setEstimate(null)
    setPicking('pickup')
  }

  if (loading) return null

  return (
    <main className="split">
      <div className="panel">
        {!connected && <p className="notice">Connection lost. Trying again.</p>}
        {ride ? (
          <RiderTrip ride={ride} driverAt={driverAt} onDone={handleDone} />
        ) : (
          <BookingForm
            {...stops}
            setStop={setStop}
            setPicking={setPicking}
            estimate={current}
            estimateError={estimateError}
            onBooked={setRide}
          />
        )}
      </div>
      {ride ? (
        <RideMap
          pickup={ride.pickup.coordinates}
          drop={ride.drop.coordinates}
          path={ride.route}
          driverAt={ride.active ? (driverAt ?? ride.driver?.location) : null}
        />
      ) : (
        <RideMap
          pickup={stops.pickup?.coordinates}
          drop={stops.drop?.coordinates}
          path={current?.path}
          onPick={(coordinates) => setStop(picking, { name: 'Pinned location', coordinates })}
        />
      )}
    </main>
  )
}

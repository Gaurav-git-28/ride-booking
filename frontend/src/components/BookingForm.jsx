import { useEffect, useState } from 'react'
import api, { errorText } from '../lib/api'
import { rupees, vehicleNames } from '../lib/format'
import PlaceInput from './PlaceInput'
import VehicleIcon from './VehicleIcon'

export default function BookingForm({ pickup, drop, setStop, setPicking, estimate, estimateError, onBooked }) {
  const [places, setPlaces] = useState([])
  const [vehicleType, setVehicleType] = useState('auto')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/places').then((res) => setPlaces(res.data.places)).catch(() => {})
  }, [])

  const useMyLocation = () => {
    setError('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        setStop('pickup', { name: 'My location', coordinates: [coords.longitude, coords.latitude] }),
      () => setError('Could not get your location. Search for the pickup or tap the map.'),
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await api.post('/rides', { pickup, drop, vehicleType })
      onBooked(res.data.ride)
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  const problem = error || estimateError
  return (
    <form className="panel-body" onSubmit={handleSubmit}>
      <h1>Where to?</h1>

      <div className="places">
        <PlaceInput
          id="pickup"
          label="Pickup"
          value={pickup}
          places={places}
          onChange={(place) => setStop('pickup', place)}
          onFocus={() => setPicking('pickup')}
        />
        <PlaceInput
          id="drop"
          label="Drop"
          value={drop}
          places={places}
          onChange={(place) => setStop('drop', place)}
          onFocus={() => setPicking('drop')}
        />
      </div>
      <button type="button" className="link" onClick={useMyLocation}>
        Pick me up from where I am
      </button>

      {pickup && drop && !estimate && !estimateError && <p className="muted">Working out the fare</p>}

      {estimate && (
        <>
          <p className="muted">
            {estimate.distanceKm} km, about {estimate.durationMin} min
            {estimate.nightCharge && '. Night charge of 25% is included.'}
          </p>
          <fieldset className="vehicles">
            <legend className="sr-only">Vehicle</legend>
            {Object.entries(estimate.fares).map(([type, fare]) => (
              <label key={type}>
                <input
                  type="radio"
                  name="vehicle"
                  value={type}
                  checked={vehicleType === type}
                  onChange={() => setVehicleType(type)}
                />
                <VehicleIcon type={type} />
                <span>{vehicleNames[type]}</span>
                <b>{rupees(fare)}</b>
              </label>
            ))}
          </fieldset>
        </>
      )}

      {problem && <p className="error" role="alert">{problem}</p>}
      <button type="submit" className="button primary" disabled={!estimate || busy}>
        {estimate ? `Book ${vehicleNames[vehicleType].toLowerCase()}` : 'Book ride'}
      </button>
    </form>
  )
}

import { useState } from 'react'
import api, { errorText } from '../lib/api'
import { rupees, vehicleNames } from '../lib/format'
import { distanceKm } from '../lib/geo'
import Stops from './Stops'

const headings = {
  REQUESTED: 'Finding you a driver',
  ACCEPTED: 'Your driver is on the way',
  ARRIVED: 'Your driver is at the pickup point',
  STARTED: 'You are on your way',
  COMPLETED: 'You have arrived',
  CANCELLED: 'This ride was cancelled',
}

export default function RiderTrip({ ride, driverAt, onDone }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { status, driver } = ride

  const run = async (action) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const cancel = () => run(() => api.patch(`/rides/${ride._id}/cancel`))
  const rate = (rating) =>
    run(async () => {
      await api.post(`/rides/${ride._id}/rating`, { rating })
      onDone()
    })

  const target = status === 'STARTED' ? ride.drop : ride.pickup
  const at = driverAt ?? driver?.location
  const showDistance = at && ['ACCEPTED', 'STARTED'].includes(status)

  return (
    <section className="panel-body">
      <h1 aria-live="polite">{headings[status]}</h1>

      {status === 'REQUESTED' && (
        <p className="muted">
          We have told {vehicleNames[ride.vehicleType].toLowerCase()} drivers near {ride.pickup.name}.
          This page updates when one accepts.
        </p>
      )}
      {status === 'CANCELLED' && ride.cancelledBy === 'driver' && (
        <p className="muted">The driver had to cancel. You have not been charged.</p>
      )}
      {showDistance && (
        <p className="muted">
          {distanceKm(at, target.coordinates).toFixed(1)} km from {target.name}
        </p>
      )}

      {ride.active && driver && (
        <div className="driver-row">
          <div>
            <strong>{driver.name}</strong>
            <span className="muted">{driver.rating ? `${driver.rating} out of 5` : 'New driver'}</span>
          </div>
          <span className="plate">{driver.vehicleNumber}</span>
          <a className="button" href={`tel:+91${driver.phone}`}>
            Call
          </a>
        </div>
      )}

      {['ACCEPTED', 'ARRIVED'].includes(status) && (
        <p className="otp">
          Tell the driver this OTP to start <b>{ride.otp}</b>
        </p>
      )}

      <Stops ride={ride} />
      <p className="fare-line">
        <span>
          {vehicleNames[ride.vehicleType]}, {ride.distanceKm} km
        </span>
        <b>{rupees(ride.fare)}</b>
      </p>

      {error && <p className="error" role="alert">{error}</p>}

      {status === 'COMPLETED' && (
        <>
          <p>Pay {rupees(ride.fare)} to {driver.name} by cash or UPI.</p>
          <fieldset className="rating" disabled={busy}>
            <legend>How was the ride?</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${n} out of 5`} onClick={() => rate(n)}>
                {n}
              </button>
            ))}
            <span className="muted">1 is poor, 5 is great</span>
          </fieldset>
        </>
      )}

      {['REQUESTED', 'ACCEPTED', 'ARRIVED'].includes(status) && (
        <button type="button" className="button danger" disabled={busy} onClick={cancel}>
          Cancel ride
        </button>
      )}
      {!ride.active && (
        <button type="button" className="button" onClick={onDone}>
          {status === 'COMPLETED' ? 'Skip rating' : 'Book another ride'}
        </button>
      )}
    </section>
  )
}

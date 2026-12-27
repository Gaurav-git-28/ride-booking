import { useState } from 'react'
import api, { errorText } from '../lib/api'
import { rupees } from '../lib/format'
import Stops from './Stops'

const headings = {
  ACCEPTED: 'Go to the pickup point',
  ARRIVED: 'Ask the rider for the OTP',
  STARTED: 'Take the rider to the drop',
  COMPLETED: 'Ride completed',
  CANCELLED: 'This ride was cancelled',
}

export default function DriverTrip({ ride, onUpdate, onDone }) {
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { status } = ride

  const send = async (url, body) => {
    setBusy(true)
    setError('')
    try {
      const res = await api.patch(url, body)
      return res.data.ride
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const move = async (step, body) => {
    const updated = await send(`/driver/rides/${ride._id}/${step}`, body)
    if (updated) onUpdate(updated)
  }

  const cancel = async () => {
    const cancelled = await send(`/rides/${ride._id}/cancel`)
    if (cancelled) onDone()
  }

  const handleStart = (e) => {
    e.preventDefault()
    move('start', { otp })
  }

  return (
    <section className="panel-body">
      <h1 aria-live="polite">{headings[status]}</h1>

      {ride.active && (
        <div className="driver-row">
          <strong>{ride.rider.name}</strong>
          <a className="button" href={`tel:+91${ride.rider.phone}`}>
            Call
          </a>
        </div>
      )}

      <Stops ride={ride} />
      <p className="fare-line">
        <span>{status === 'COMPLETED' ? 'Collect from rider' : `${ride.distanceKm} km`}</span>
        <b>{rupees(ride.fare)}</b>
      </p>

      {error && <p className="error" role="alert">{error}</p>}

      {status === 'ACCEPTED' && (
        <button type="button" className="button primary" disabled={busy} onClick={() => move('arrived')}>
          I have reached the pickup
        </button>
      )}
      {status === 'ARRIVED' && (
        <form className="otp-form" onSubmit={handleStart}>
          <label htmlFor="otp">OTP from rider</label>
          <input
            id="otp"
            inputMode="numeric"
            autoComplete="off"
            pattern="\d{4}"
            title="4 digit OTP"
            maxLength={4}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
          />
          <button type="submit" className="button primary" disabled={busy}>
            Start ride
          </button>
        </form>
      )}
      {status === 'STARTED' && (
        <button type="button" className="button primary" disabled={busy} onClick={() => move('complete')}>
          Complete ride
        </button>
      )}
      {['ACCEPTED', 'ARRIVED'].includes(status) && (
        <button type="button" className="button danger" disabled={busy} onClick={cancel}>
          Cancel ride
        </button>
      )}
      {!ride.active && (
        <button type="button" className="button primary" onClick={onDone}>
          Back to requests
        </button>
      )}
    </section>
  )
}

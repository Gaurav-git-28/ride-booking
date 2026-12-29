import { useCallback, useEffect, useState } from 'react'
import Pager from '../components/Pager'
import api, { errorText } from '../lib/api'
import { dateTime, rupees, statusNames, vehicleNames } from '../lib/format'

function driverStatus(driver) {
  if (!driver.isVerified) return 'Not verified'
  return driver.isOnline ? 'Online' : 'Offline'
}

export default function Admin() {
  const [summary, setSummary] = useState(null)
  const [drivers, setDrivers] = useState([])
  const [rides, setRides] = useState(null)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')

  const loadDrivers = useCallback(
    () =>
      Promise.all([api.get('/admin/summary'), api.get('/admin/drivers', { params: { limit: 50 } })])
        .then(([summaryRes, driversRes]) => {
          setSummary(summaryRes.data)
          setDrivers(driversRes.data.drivers)
        })
        .catch((err) => setError(errorText(err))),
    [],
  )

  useEffect(() => {
    loadDrivers()
  }, [loadDrivers])

  useEffect(() => {
    api
      .get('/admin/rides', { params: { page, status: status || undefined } })
      .then((res) => setRides(res.data))
      .catch((err) => setError(errorText(err)))
  }, [page, status])

  const setVerified = async (driver, isVerified) => {
    setError('')
    try {
      await api.patch(`/admin/drivers/${driver._id}/verify`, { isVerified })
      await loadDrivers()
    } catch (err) {
      setError(errorText(err))
    }
  }

  const countOf = (name) => summary.byStatus.find((s) => s._id === name)?.count ?? 0

  return (
    <main className="page page-wide">
      <h1>Last 7 days</h1>
      {error && <p className="error" role="alert">{error}</p>}

      {summary && (
        <>
          <p>
            {countOf('COMPLETED')} rides completed and {countOf('CANCELLED')} cancelled.
            Drivers: {summary.drivers.online} online, {summary.drivers.pending} waiting to be verified.
          </p>
          <div className="two-col">
            <table>
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th className="num">Rides</th>
                  <th className="num">Fares</th>
                </tr>
              </thead>
              <tbody>
                {summary.byVehicle.map((row) => (
                  <tr key={row._id}>
                    <td>{vehicleNames[row._id]}</td>
                    <td className="num">{row.rides}</td>
                    <td className="num">{rupees(row.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <table>
              <thead>
                <tr>
                  <th>Busiest pickups</th>
                  <th className="num">Rides</th>
                </tr>
              </thead>
              <tbody>
                {summary.topPickups.map((row) => (
                  <tr key={row._id}>
                    <td>{row._id}</td>
                    <td className="num">{row.rides}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2>Drivers</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Vehicle</th>
              <th>Rating</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver) => (
              <tr key={driver._id}>
                <td>{driver.name}</td>
                <td>{driver.phone}</td>
                <td>
                  {vehicleNames[driver.vehicleType]} <span className="plate">{driver.vehicleNumber}</span>
                </td>
                <td>{driver.rating ?? 'None yet'}</td>
                <td>{driverStatus(driver)}</td>
                <td className="num">
                  <button
                    type="button"
                    className={driver.isVerified ? 'link' : 'button primary'}
                    onClick={() => setVerified(driver, !driver.isVerified)}
                  >
                    {driver.isVerified ? 'Unverify' : 'Verify'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="heading-row">
        <h2>Rides</h2>
        <label>
          Show{' '}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All</option>
            {Object.entries(statusNames).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {rides?.total === 0 && <p className="muted">No rides to show.</p>}
      {rides?.total > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Booked</th>
                <th>Rider</th>
                <th>Driver</th>
                <th>Trip</th>
                <th>Status</th>
                <th className="num">Fare</th>
              </tr>
            </thead>
            <tbody>
              {rides.rides.map((ride) => (
                <tr key={ride._id}>
                  <td className="nowrap">{dateTime(ride.createdAt)}</td>
                  <td>{ride.rider?.name}</td>
                  <td>{ride.driver?.name}</td>
                  <td>
                    {ride.pickup.name} to {ride.drop.name}
                  </td>
                  <td>{statusNames[ride.status]}</td>
                  <td className="num">{rupees(ride.fare)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rides && <Pager page={page} pages={rides.pages} onChange={setPage} />}
    </main>
  )
}

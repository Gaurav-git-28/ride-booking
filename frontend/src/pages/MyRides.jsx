import { useEffect, useState } from 'react'
import Pager from '../components/Pager'
import Stops from '../components/Stops'
import { useAuth } from '../hooks/useAuth'
import api, { errorText } from '../lib/api'
import { dateTime, rupees, statusNames, vehicleNames } from '../lib/format'

export default function MyRides() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/rides', { params: { page } })
      .then((res) => setData(res.data))
      .catch((err) => setError(errorText(err)))
  }, [page])

  const other = user.role === 'driver' ? 'rider' : 'driver'

  return (
    <main className="page">
      <h1>My rides</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {data?.total === 0 && <p className="muted">Rides you finish or cancel are listed here.</p>}
      <ul className="history">
        {data?.rides.map((ride) => (
          <li key={ride._id}>
            <div>
              <time dateTime={ride.createdAt}>{dateTime(ride.createdAt)}</time>
              <span className="muted">
                {vehicleNames[ride.vehicleType]}
                {ride[other] && ` with ${ride[other].name}`}
              </span>
            </div>
            <Stops ride={ride} />
            <div className="amount">
              {ride.status === 'COMPLETED' ? (
                <b>{rupees(ride.fare)}</b>
              ) : (
                <span className="muted">{statusNames[ride.status]}</span>
              )}
              {ride.rating && <span className="muted">Rated {ride.rating}/5</span>}
            </div>
          </li>
        ))}
      </ul>
      {data && <Pager page={page} pages={data.pages} onChange={setPage} />}
    </main>
  )
}

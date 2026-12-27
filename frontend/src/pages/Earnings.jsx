import { useEffect, useState } from 'react'
import api, { errorText } from '../lib/api'
import { rupees } from '../lib/format'

const dayName = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })

export default function Earnings() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/driver/earnings')
      .then((res) => setData(res.data))
      .catch((err) => setError(errorText(err)))
  }, [])

  return (
    <main className="page">
      <h1>Earnings</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {data && (
        <>
          <p>
            <b className="big">{rupees(data.total)}</b> in the last 30 days
          </p>
          {data.days.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Day</th>
                    <th className="num">Rides</th>
                    <th className="num">Distance</th>
                    <th className="num">Earned</th>
                  </tr>
                </thead>
                <tbody>
                  {data.days.map((day) => (
                    <tr key={day.date}>
                      <td>{dayName(day.date)}</td>
                      <td className="num">{day.rides}</td>
                      <td className="num">{day.distanceKm} km</td>
                      <td className="num">{rupees(day.earned)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </main>
  )
}

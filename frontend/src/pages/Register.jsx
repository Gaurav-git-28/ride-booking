import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../hooks/useAuth'
import api, { errorText } from '../lib/api'

export default function Register() {
  const { setUser } = useAuth()
  const [role, setRole] = useState('rider')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await api.post('/auth/register', Object.fromEntries(new FormData(e.target)))
      setUser(res.data.user)
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <AuthLayout>
      <h1>Create your account</h1>
      <form onSubmit={handleSubmit}>
        <fieldset className="choice">
          <legend>I want to</legend>
          {[
            ['rider', 'Book rides'],
            ['driver', 'Drive'],
          ].map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="role"
                value={value}
                checked={role === value}
                onChange={() => setRole(value)}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <label htmlFor="name">Full name</label>
        <input id="name" name="name" autoComplete="name" maxLength={60} required />
        <label htmlFor="phone">Mobile number</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel-national"
          pattern="[6-9]\d{9}"
          title="10 digit mobile number"
          required
        />
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password (at least 8 characters)</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />

        {role === 'driver' && (
          <>
            <label htmlFor="vehicleType">Vehicle</label>
            <select id="vehicleType" name="vehicleType" defaultValue="auto">
              <option value="bike">Bike</option>
              <option value="auto">Auto</option>
              <option value="car">Car</option>
            </select>
            <label htmlFor="vehicleNumber">Vehicle number</label>
            <input id="vehicleNumber" name="vehicleNumber" placeholder="UP78AB1234" required />
          </>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="button primary">Create account</button>
      </form>
      <p>
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  )
}

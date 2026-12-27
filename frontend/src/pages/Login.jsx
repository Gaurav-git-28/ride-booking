import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../hooks/useAuth'
import api, { errorText } from '../lib/api'

export default function Login() {
  const { setUser } = useAuth()
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await api.post('/auth/login', Object.fromEntries(new FormData(e.target)))
      setUser(res.data.user)
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <AuthLayout>
      <h1>Bike, auto or car, anywhere in Kanpur</h1>
      <form onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="button primary">Log in</button>
      </form>
      <p>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  )
}

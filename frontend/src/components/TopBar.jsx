import { NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const links = {
  rider: [
    ['/book', 'Book'],
    ['/rides', 'My rides'],
  ],
  driver: [
    ['/drive', 'Drive'],
    ['/earnings', 'Earnings'],
    ['/rides', 'My rides'],
  ],
  admin: [],
}

export default function TopBar() {
  const { user, logout } = useAuth()
  return (
    <header className="topbar">
      <span className="brand">Ryvo</span>
      <nav>
        {links[user.role].map(([to, label]) => (
          <NavLink key={to} to={to}>
            {label}
          </NavLink>
        ))}
      </nav>
      <span className="who">{user.name}</span>
      <button type="button" className="link" onClick={logout}>
        Log out
      </button>
    </header>
  )
}

import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import TopBar from './components/TopBar'
import { useAuth } from './hooks/useAuth'
import Admin from './pages/Admin'
import BookRide from './pages/BookRide'
import Drive from './pages/Drive'
import Earnings from './pages/Earnings'
import Login from './pages/Login'
import MyRides from './pages/MyRides'
import Register from './pages/Register'

const homeFor = { rider: '/book', driver: '/drive', admin: '/admin' }

function RoleRoute({ roles }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to={homeFor[user.role]} replace />
  return (
    <>
      <TopBar />
      <Outlet />
    </>
  )
}

function GuestRoute() {
  const { user } = useAuth()
  return user ? <Navigate to={homeFor[user.role]} replace /> : <Outlet />
}

export default function App() {
  const { user, loading } = useAuth()
  if (loading) return null

  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route element={<RoleRoute roles={['rider']} />}>
        <Route path="/book" element={<BookRide />} />
      </Route>
      <Route element={<RoleRoute roles={['rider', 'driver']} />}>
        <Route path="/rides" element={<MyRides />} />
      </Route>
      <Route element={<RoleRoute roles={['driver']} />}>
        <Route path="/drive" element={<Drive />} />
        <Route path="/earnings" element={<Earnings />} />
      </Route>
      <Route element={<RoleRoute roles={['admin']} />}>
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<Navigate to={user ? homeFor[user.role] : '/login'} replace />} />
    </Routes>
  )
}

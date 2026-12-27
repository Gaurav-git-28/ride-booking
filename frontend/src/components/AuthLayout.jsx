import RideMap from './RideMap'

export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <div className="auth-map" inert>
        <RideMap still />
      </div>
      <main className="auth-panel">
        <span className="brand">Ryvo</span>
        {children}
      </main>
    </div>
  )
}

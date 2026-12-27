import { useEffect } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet'

const KANPUR = [26.4684, 80.3319]
const flip = ([lng, lat]) => [lat, lng] // the API is lng first, Leaflet is lat first

const icon = (className, size) =>
  L.divIcon({ className, iconSize: [size, size], iconAnchor: [size / 2, size / 2] })

const icons = {
  pickup: icon('pin pin-pickup', 18),
  drop: icon('pin pin-drop', 18),
  driver: icon('pin pin-driver', 26),
}

function FitTo({ points }) {
  const map = useMap()
  const key = JSON.stringify(points)
  useEffect(() => {
    const coords = JSON.parse(key).map(flip)
    if (coords.length === 1) map.setView(coords[0], Math.max(map.getZoom(), 14))
    if (coords.length > 1) map.fitBounds(coords, { padding: [50, 50], maxZoom: 16 })
  }, [map, key])
  return null
}

function ClickHandler({ onPick }) {
  useMapEvents({
    click: ({ latlng }) => onPick([Number(latlng.lng.toFixed(5)), Number(latlng.lat.toFixed(5))]),
  })
  return null
}

export default function RideMap({ pickup, drop, path, driverAt, onPick, still = false }) {
  const stops = [pickup, drop].filter(Boolean)
  const frozen = still && {
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    keyboard: false,
    touchZoom: false,
  }

  return (
    <MapContainer
      className={onPick ? 'map map-pickable' : 'map'}
      center={KANPUR}
      zoom={13}
      zoomControl={!still}
      {...frozen}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      {path && <Polyline positions={path.map(flip)} pathOptions={{ color: '#14532d', weight: 5 }} />}
      {pickup && <Marker position={flip(pickup)} icon={icons.pickup} title="Pickup" />}
      {drop && <Marker position={flip(drop)} icon={icons.drop} title="Drop" />}
      {driverAt && <Marker position={flip(driverAt)} icon={icons.driver} title="Driver" />}
      <FitTo points={stops} />
      {onPick && <ClickHandler onPick={onPick} />}
    </MapContainer>
  )
}

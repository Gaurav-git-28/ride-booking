import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import api from '../lib/api'

// Keeps the current ride in sync. `handlers` adds listeners for other socket events.
export function useActiveRide(handlers = {}) {
  const [ride, setRide] = useState(null)
  const [driverAt, setDriverAt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [connected, setConnected] = useState(true)
  const socketRef = useRef(null)
  const handlersRef = useRef(handlers)

  useEffect(() => {
    handlersRef.current = handlers
  })

  useEffect(() => {
    const socket = io()
    socketRef.current = socket

    const load = async () => {
      try {
        const res = await api.get('/rides/active')
        // A ride that ended while we were offline stays on screen until it's dismissed.
        setRide((current) => res.data.ride ?? (current?.active ? null : current))
      } finally {
        setLoading(false)
      }
    }

    load().catch(() => {})
    socket.on('connect', () => {
      setConnected(true)
      // updates sent while the connection was down are gone, so ask again
      load().catch(() => {})
    })
    socket.on('disconnect', () => setConnected(false))
    socket.on('connect_error', () => setConnected(false))
    socket.on('ride:update', setRide)
    socket.on('ride:location', (data) => setDriverAt(data.coordinates))
    for (const event of Object.keys(handlersRef.current)) {
      socket.on(event, (data) => handlersRef.current[event](data))
    }

    return () => socket.disconnect()
  }, [])

  const emit = useCallback((event, data) => socketRef.current?.emit(event, data), [])
  const clear = () => {
    setRide(null)
    setDriverAt(null)
  }

  return { ride, setRide, driverAt, loading, connected, emit, clear }
}

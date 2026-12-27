import { parseCookie } from 'cookie'
import jwt from 'jsonwebtoken'
import { Server } from 'socket.io'
import driverModel from '../models/driver.model.js'
import rideModel from '../models/ride.model.js'
import { parsePoint } from './point.service.js'

let io

export function initSocket(server) {
  io = new Server(server)

  io.use((socket, next) => {
    try {
      const { token } = parseCookie(socket.handshake.headers.cookie || '')
      const { userId, role } = jwt.verify(token, process.env.JWT_SECRET)
      socket.user = { id: userId, role }
      next()
    } catch {
      next(new Error('Unauthorized'))
    }
  })

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`)
    if (socket.user.role !== 'driver') return

    socket.join('drivers')
    socket.on('driver:location', async (payload) => {
      const point = parsePoint(payload)
      if (!point) return
      try {
        await saveDriverLocation(socket.user.id, point)
      } catch (err) {
        console.error('Could not save driver location:', err.message)
      }
    })
  })

  return io
}

async function saveDriverLocation(driverId, coordinates) {
  await driverModel.updateOne(
    { user: driverId, isOnline: true },
    { location: { type: 'Point', coordinates } },
  )
  const ride = await rideModel.findOne({ driver: driverId, active: true }).select('rider').lean()
  if (ride) emitToUser(ride.rider, 'ride:location', { rideId: ride._id, coordinates })
}

export const emitToUser = (userId, event, data) => io?.to(`user:${userId}`).emit(event, data)
export const emitToDrivers = (event, data) => io?.to('drivers').emit(event, data)

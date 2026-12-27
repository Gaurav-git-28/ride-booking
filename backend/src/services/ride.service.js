import driverModel from '../models/driver.model.js'
import rideModel from '../models/ride.model.js'
import { emitToUser } from './socket.service.js'

export const SEARCH_RADIUS_M = 6000

export async function findNearbyDrivers(ride) {
  const drivers = await driverModel
    .find({
      isOnline: true,
      isVerified: true,
      vehicleType: ride.vehicleType,
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: ride.pickup.coordinates },
          $maxDistance: SEARCH_RADIUS_M,
        },
      },
    })
    .limit(20)
    .select('user')
    .lean()

  const ids = drivers.map((d) => d.user)
  const busy = await rideModel.distinct('driver', { active: true, driver: { $in: ids } })
  const busyIds = new Set(busy.map(String))
  return ids.filter((id) => !busyIds.has(String(id)))
}

// Everything a ride screen needs. Only the rider gets to see the OTP.
export async function getRideDetails(rideId, role) {
  const query = rideModel
    .findById(rideId)
    .select(role === 'rider' ? '+route +otp' : '+route')
    .populate('rider', 'name phone')
    .populate('driver', 'name phone')
  const ride = (await query)?.toObject()
  if (!ride) return null

  if (ride.driver) {
    const driver = await driverModel.findOne({ user: ride.driver._id })
    if (driver) Object.assign(ride.driver, driver.summary())
  }
  if (!ride.active) delete ride.otp
  return ride
}

export async function notifyRide(rideId) {
  const [forRider, forDriver] = await Promise.all([
    getRideDetails(rideId, 'rider'),
    getRideDetails(rideId, 'driver'),
  ])
  emitToUser(forRider.rider._id, 'ride:update', forRider)
  if (forDriver.driver) emitToUser(forDriver.driver._id, 'ride:update', forDriver)
}

import { randomInt } from 'node:crypto'
import driverModel from '../models/driver.model.js'
import rideModel from '../models/ride.model.js'
import { HttpError } from '../middlewares/error.middleware.js'
import { calculateFare, isNight, VEHICLES } from '../services/fare.service.js'
import { getPaging } from '../services/page.service.js'
import { inServiceArea, parsePoint } from '../services/point.service.js'
import { findNearbyDrivers, getRideDetails, notifyRide } from '../services/ride.service.js'
import { distanceKm, getRoute } from '../services/route.service.js'
import { emitToDrivers, emitToUser } from '../services/socket.service.js'

function readStop(stop, label) {
  const coordinates = parsePoint(stop?.coordinates)
  if (!coordinates) throw new HttpError(400, `Choose a ${label} point`)
  if (!inServiceArea(coordinates)) throw new HttpError(400, 'We only run in and around Kanpur')
  return { name: stop.name || 'Pinned location', coordinates }
}

function readTrip(body) {
  const pickup = readStop(body?.pickup, 'pickup')
  const drop = readStop(body?.drop, 'drop')
  if (distanceKm(pickup.coordinates, drop.coordinates) < 0.3) {
    throw new HttpError(400, 'Pickup and drop are too close to each other')
  }
  return { pickup, drop }
}

export async function estimateRide(req, res) {
  const { pickup, drop } = readTrip(req.body)
  const route = await getRoute(pickup.coordinates, drop.coordinates)
  const fares = Object.fromEntries(
    Object.keys(VEHICLES).map((type) => [
      type,
      calculateFare(type, route.distanceKm, route.durationMin),
    ]),
  )
  res.json({ ...route, fares, nightCharge: isNight() })
}

export async function createRide(req, res) {
  const { pickup, drop } = readTrip(req.body)
  const { vehicleType } = req.body
  if (!Object.hasOwn(VEHICLES, vehicleType)) throw new HttpError(400, 'Choose a vehicle')

  // The fare is worked out again here, whatever the client was shown or sends.
  const { path, ...trip } = await getRoute(pickup.coordinates, drop.coordinates)
  const ride = await rideModel.create({
    rider: req.user.id,
    vehicleType,
    pickup,
    drop,
    route: path,
    ...trip,
    fare: calculateFare(vehicleType, trip.distanceKm, trip.durationMin),
    otp: String(randomInt(1000, 10000)),
  })

  const drivers = await findNearbyDrivers(ride)
  drivers.forEach((id) => emitToUser(id, 'request:new'))

  res.status(201).json({
    message: 'Looking for a driver',
    ride: await getRideDetails(ride._id, 'rider'),
  })
}

export async function getActiveRide(req, res) {
  const ride = await rideModel.findOne({ [req.user.role]: req.user.id, active: true }).select('_id')
  res.json({ ride: ride && (await getRideDetails(ride._id, req.user.role)) })
}

export async function getMyRides(req, res) {
  const { page, limit, skip } = getPaging(req.query)
  const filter = { [req.user.role]: req.user.id, active: false }
  const [rides, total] = await Promise.all([
    rideModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('driver', 'name')
      .populate('rider', 'name')
      .lean(),
    rideModel.countDocuments(filter),
  ])
  res.json({ rides, page, pages: Math.ceil(total / limit), total })
}

export async function getRideById(req, res) {
  const ride = await getRideDetails(req.params.rideId, req.user.role)
  const allowed =
    ride &&
    (req.user.role === 'admin' ||
      String(ride.rider._id) === req.user.id ||
      String(ride.driver?._id) === req.user.id)
  if (!allowed) throw new HttpError(404, 'Ride not found')
  res.json({ ride })
}

export async function cancelRide(req, res) {
  const { role, id } = req.user
  const ride = await rideModel.findOneAndUpdate(
    {
      _id: req.params.rideId,
      [role]: id,
      status: { $in: ['REQUESTED', 'ACCEPTED', 'ARRIVED'] },
    },
    { status: 'CANCELLED', active: false, cancelledBy: role },
    { returnDocument: 'after' },
  )
  if (!ride) throw new HttpError(409, 'This ride can no longer be cancelled')

  await notifyRide(ride._id)
  if (!ride.driver) emitToDrivers('request:closed', ride._id)
  res.json({ message: 'Ride cancelled', ride })
}

export async function rateRide(req, res) {
  const rating = req.body?.rating
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpError(400, 'Rating should be between 1 and 5')
  }

  const ride = await rideModel.findOneAndUpdate(
    {
      _id: req.params.rideId,
      rider: req.user.id,
      status: 'COMPLETED',
      rating: { $exists: false },
    },
    { rating },
    { returnDocument: 'after' },
  )
  if (!ride) throw new HttpError(409, 'This ride cannot be rated')

  await driverModel.updateOne(
    { user: ride.driver },
    { $inc: { ratingSum: rating, ratingCount: 1 } },
  )
  res.json({ message: 'Thanks for rating', rating })
}

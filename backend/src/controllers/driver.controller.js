import mongoose from 'mongoose'
import driverModel from '../models/driver.model.js'
import rideModel from '../models/ride.model.js'
import { HttpError } from '../middlewares/error.middleware.js'
import { parsePoint } from '../services/point.service.js'
import { getRideDetails, notifyRide, SEARCH_RADIUS_M } from '../services/ride.service.js'
import { distanceKm } from '../services/route.service.js'
import { emitToDrivers } from '../services/socket.service.js'

export async function setOnline(req, res) {
  const { isOnline, coordinates } = req.body ?? {}
  const driver = await driverModel.findOne({ user: req.user.id })

  if (isOnline === true) {
    if (!driver.isVerified) {
      throw new HttpError(403, 'Your account has not been verified yet')
    }
    const point = parsePoint(coordinates)
    if (!point) throw new HttpError(400, 'Turn on location to go online')
    driver.location = { type: 'Point', coordinates: point }
  } else if (await rideModel.exists({ driver: req.user.id, active: true })) {
    throw new HttpError(409, 'Finish your current ride before going offline')
  }

  driver.isOnline = isOnline === true
  await driver.save()
  res.json({ message: driver.isOnline ? 'You are online' : 'You are offline', driver: driver.summary() })
}

export async function getRequests(req, res) {
  const driver = await driverModel.findOne({ user: req.user.id })
  if (!driver.isOnline || !driver.isVerified) return res.json({ requests: [] })

  const rides = await rideModel
    .find({
      status: 'REQUESTED',
      vehicleType: driver.vehicleType,
      pickup: { $near: { $geometry: driver.location, $maxDistance: SEARCH_RADIUS_M } },
    })
    .limit(10)
    .select('pickup drop distanceKm durationMin fare createdAt')
    .lean()

  const requests = rides.map((ride) => ({
    ...ride,
    awayKm: Number(distanceKm(driver.location.coordinates, ride.pickup.coordinates).toFixed(1)),
  }))
  res.json({ requests })
}

export async function acceptRide(req, res) {
  const driver = await driverModel.findOne({ user: req.user.id })
  if (!driver.isOnline || !driver.isVerified) {
    throw new HttpError(403, 'Go online to accept rides')
  }

  // Matching on REQUESTED in the update itself means only the first driver gets it.
  const ride = await rideModel.findOneAndUpdate(
    { _id: req.params.rideId, status: 'REQUESTED', vehicleType: driver.vehicleType },
    { status: 'ACCEPTED', driver: req.user.id, acceptedAt: new Date() },
  )
  if (!ride) throw new HttpError(409, 'This ride has already been taken')

  emitToDrivers('request:closed', ride._id)
  await sendUpdatedRide(res, ride._id, 'Ride accepted')
}

async function moveRide(req, from, changes) {
  const ride = await rideModel.findOneAndUpdate(
    { _id: req.params.rideId, driver: req.user.id, status: from },
    changes,
  )
  if (!ride) throw new HttpError(409, 'This ride has moved on, refresh and try again')
  return ride
}

async function sendUpdatedRide(res, rideId, message) {
  await notifyRide(rideId)
  res.json({ message, ride: await getRideDetails(rideId, 'driver') })
}

export async function markArrived(req, res) {
  const ride = await moveRide(req, 'ACCEPTED', { status: 'ARRIVED' })
  await sendUpdatedRide(res, ride._id, 'Rider has been told you are here')
}

export async function startRide(req, res) {
  const current = await rideModel
    .findOne({ _id: req.params.rideId, driver: req.user.id })
    .select('+otp')
  if (!current) throw new HttpError(404, 'Ride not found')
  if (current.status === 'ARRIVED' && current.otp !== req.body?.otp) {
    throw new HttpError(400, 'Wrong OTP, ask the rider again')
  }

  const ride = await moveRide(req, 'ARRIVED', { status: 'STARTED', startedAt: new Date() })
  await sendUpdatedRide(res, ride._id, 'Ride started')
}

export async function completeRide(req, res) {
  const ride = await moveRide(req, 'STARTED', {
    status: 'COMPLETED',
    active: false,
    completedAt: new Date(),
  })
  await sendUpdatedRide(res, ride._id, 'Ride completed')
}

export async function getEarnings(req, res) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const days = await rideModel.aggregate([
    {
      $match: {
        driver: new mongoose.Types.ObjectId(req.user.id),
        status: 'COMPLETED',
        completedAt: { $gte: since },
      },
    },
    {
      $group: {
        _id: { $dateToString: { date: '$completedAt', format: '%Y-%m-%d', timezone: 'Asia/Kolkata' } },
        rides: { $sum: 1 },
        distanceKm: { $sum: '$distanceKm' },
        earned: { $sum: '$fare' },
      },
    },
    { $sort: { _id: -1 } },
    { $project: { _id: 0, date: '$_id', rides: 1, earned: 1, distanceKm: { $round: ['$distanceKm', 1] } } },
  ])
  res.json({ days, total: days.reduce((sum, day) => sum + day.earned, 0) })
}

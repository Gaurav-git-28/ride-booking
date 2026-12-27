import driverModel from '../models/driver.model.js'
import rideModel from '../models/ride.model.js'
import { HttpError } from '../middlewares/error.middleware.js'
import { getPaging } from '../services/page.service.js'

const STATUSES = rideModel.schema.path('status').enumValues

export async function getSummary(req, res) {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const [result] = await rideModel.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byVehicle: [
          { $match: { status: 'COMPLETED' } },
          { $group: { _id: '$vehicleType', rides: { $sum: 1 }, amount: { $sum: '$fare' } } },
          { $sort: { amount: -1 } },
        ],
        topPickups: [
          { $group: { _id: '$pickup.name', rides: { $sum: 1 } } },
          { $sort: { rides: -1, _id: 1 } },
          { $limit: 5 },
        ],
      },
    },
  ])

  const [online, pending] = await Promise.all([
    driverModel.countDocuments({ isOnline: true }),
    driverModel.countDocuments({ isVerified: false }),
  ])
  res.json({ ...result, drivers: { online, pending } })
}

export async function getAllRides(req, res) {
  const { page, limit, skip } = getPaging(req.query, 15)
  const filter = STATUSES.includes(req.query.status) ? { status: req.query.status } : {}
  const [rides, total] = await Promise.all([
    rideModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('rider', 'name')
      .populate('driver', 'name')
      .lean(),
    rideModel.countDocuments(filter),
  ])
  res.json({ rides, page, pages: Math.ceil(total / limit), total })
}

export async function getDrivers(req, res) {
  const { page, limit, skip } = getPaging(req.query, 20)
  const [drivers, total] = await Promise.all([
    driverModel
      .find()
      .sort({ isVerified: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name phone'),
    driverModel.countDocuments(),
  ])
  res.json({
    drivers: drivers.map((driver) => ({
      _id: driver._id,
      name: driver.user?.name,
      phone: driver.user?.phone,
      ...driver.summary(),
    })),
    page,
    pages: Math.ceil(total / limit),
    total,
  })
}

export async function verifyDriver(req, res) {
  const isVerified = req.body?.isVerified === true
  const driver = await driverModel.findByIdAndUpdate(
    req.params.driverId,
    // a driver who loses verification stops getting requests straight away
    isVerified ? { isVerified } : { isVerified, isOnline: false },
    { returnDocument: 'after' },
  )
  if (!driver) throw new HttpError(404, 'Driver not found')
  res.json({ message: isVerified ? 'Driver verified' : 'Verification removed', driver: driver.summary() })
}

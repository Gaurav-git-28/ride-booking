// Adds demo accounts and some past rides. Safe to run twice.
import 'dotenv/config'
import mongoose from 'mongoose'
import connectToDB from '../src/config/db.js'
import places from '../src/data/places.js'
import driverModel from '../src/models/driver.model.js'
import rideModel from '../src/models/ride.model.js'
import userModel from '../src/models/user.model.js'
import { calculateFare } from '../src/services/fare.service.js'
import { distanceKm } from '../src/services/route.service.js'

if (process.env.NODE_ENV === 'production') {
  console.error('Not seeding demo accounts in production')
  process.exit(1)
}

const PASSWORD = 'ryvo1234'
const DAY = 24 * 60 * 60 * 1000

const users = [
  { name: 'Admin', email: 'admin@ryvo.test', phone: '9000000001', role: 'admin' },
  { name: 'Shreya Tiwari', email: 'rider@ryvo.test', phone: '9000000002', role: 'rider' },
  { name: 'Ramesh Yadav', email: 'auto@ryvo.test', phone: '9000000003', role: 'driver', vehicle: ['auto', 'UP78CT4821'] },
  { name: 'Imran Khan', email: 'bike@ryvo.test', phone: '9000000004', role: 'driver', vehicle: ['bike', 'UP78GK1093'] },
  { name: 'Sandeep Gupta', email: 'car@ryvo.test', phone: '9000000005', role: 'driver', vehicle: ['car', 'UP78FN6650'] },
  { name: 'Vikas Pal', email: 'new@ryvo.test', phone: '9000000006', role: 'driver', vehicle: ['auto', 'UP78DT7314'], pending: true },
]

await connectToDB(process.env.MONGO_URI)

const ids = {}
for (const { vehicle, pending, ...details } of users) {
  let user = await userModel.findOne({ email: details.email })
  user ??= await userModel.create({ ...details, password: PASSWORD })
  ids[details.email] = user._id

  if (vehicle && !(await driverModel.exists({ user: user._id }))) {
    const [vehicleType, vehicleNumber] = vehicle
    await driverModel.create({ user: user._id, vehicleType, vehicleNumber, isVerified: !pending })
  }
}

const rider = ids['rider@ryvo.test']
if (!(await rideModel.exists({ rider }))) {
  const types = ['auto', 'bike', 'auto', 'car']
  const rides = Array.from({ length: 36 }, (_, i) => {
    const pickup = places[(i * 7) % places.length]
    const drop = places[(i * 11 + 5) % places.length]
    const vehicleType = types[i % types.length]
    const km = Number((distanceKm(pickup.coordinates, drop.coordinates) * 1.3).toFixed(1))
    const minutes = Math.ceil((km / 22) * 60)
    const createdAt = new Date(Date.now() - i * 0.6 * DAY - 2 * 60 * 60 * 1000)
    const cancelled = i % 9 === 4
    return {
      rider,
      driver: ids[`${vehicleType}@ryvo.test`],
      vehicleType,
      pickup,
      drop,
      distanceKm: km,
      durationMin: minutes,
      fare: calculateFare(vehicleType, km, minutes, createdAt),
      otp: '0000',
      active: false,
      status: cancelled ? 'CANCELLED' : 'COMPLETED',
      ...(cancelled
        ? { cancelledBy: 'rider' }
        : { completedAt: new Date(createdAt.getTime() + (minutes + 8) * 60 * 1000) }),
      createdAt,
    }
  }).filter((ride) => ride.distanceKm > 0.5)
  await rideModel.insertMany(rides)
}

console.log(`Demo accounts are ready, the password for all of them is ${PASSWORD}:`)
users.forEach((user) => console.log(`  ${user.role.padEnd(7)} ${user.email}`))
await mongoose.disconnect()

import assert from 'node:assert/strict'
import { once } from 'node:events'
import http from 'node:http'
import { after, before, beforeEach, test } from 'node:test'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import { io as connect } from 'socket.io-client'

process.env.JWT_SECRET = 'test-secret'
process.env.OSRM_URL = '' // straight line distances, so no network needed

const { default: app } = await import('../src/app.js')
const { initSocket } = await import('../src/services/socket.service.js')
const { calculateFare } = await import('../src/services/fare.service.js')
const { default: userModel } = await import('../src/models/user.model.js')
const { default: driverModel } = await import('../src/models/driver.model.js')

const station = { name: 'Kanpur Central Station', coordinates: [80.3512, 26.4539] }
const mall = { name: 'Z Square Mall', coordinates: [80.3527, 26.4734] }
const trip = { pickup: station, drop: mall, vehicleType: 'auto' }

let mongod, server, io, url
let count = 0

before(async () => {
  mongod = await MongoMemoryServer.create()
  await mongoose.connect(mongod.getUri())
  server = http.createServer(app)
  io = initSocket(server)
  server.listen(0)
  await once(server, 'listening')
  url = `http://localhost:${server.address().port}`
})

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany()))
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
})

after(async () => {
  await io.close()
  await mongoose.disconnect()
  await mongod.stop()
})

const api = (cookie) => async (method, path, body) => {
  const res = await fetch(`${url}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json(), cookie: res.headers.getSetCookie()[0]?.split(';')[0] }
}

async function signUp(extra = {}) {
  const n = String(++count)
  const res = await api()('POST', '/auth/register', {
    name: `User ${n}`,
    email: `user${n}@example.com`,
    phone: `9${n.padStart(9, '0')}`,
    password: 'long-enough',
    ...extra,
  })
  assert.equal(res.status, 201, res.body.message)
  return Object.assign(api(res.cookie), { cookie: res.cookie, user: res.body.user })
}

async function onlineDriver(vehicleType = 'auto') {
  const driver = await signUp({
    role: 'driver',
    vehicleType,
    vehicleNumber: `UP78AB${String(count).padStart(4, '0')}`,
  })
  await driverModel.updateOne({ user: driver.user._id }, { isVerified: true })
  const res = await driver('PATCH', '/driver/status', { isOnline: true, coordinates: [80.35, 26.455] })
  assert.equal(res.status, 200, res.body.message)
  return driver
}

test('a ride goes from booking to rating', async () => {
  const rider = await signUp()
  const driver = await onlineDriver()

  const { body: booked } = await rider('POST', '/rides', { ...trip, fare: 1 })
  const { _id: id, otp, fare } = booked.ride
  assert.ok(fare >= 45, 'fare sent by the client is ignored')

  const { body: list } = await driver('GET', '/driver/requests')
  assert.equal(list.requests[0]._id, id)

  const accepted = await driver('PATCH', `/driver/rides/${id}/accept`)
  assert.equal(accepted.body.ride.status, 'ACCEPTED')
  assert.equal(accepted.body.ride.otp, undefined, 'driver must ask the rider for the OTP')

  assert.equal((await driver('PATCH', `/driver/rides/${id}/start`, { otp })).status, 409)
  await driver('PATCH', `/driver/rides/${id}/arrived`)
  assert.equal((await driver('PATCH', `/driver/rides/${id}/start`, { otp: 'nope' })).status, 400)
  assert.equal((await driver('PATCH', `/driver/rides/${id}/start`, { otp })).status, 200)
  assert.equal((await rider('PATCH', `/rides/${id}/cancel`)).status, 409)
  assert.equal((await driver('PATCH', `/driver/rides/${id}/complete`)).status, 200)

  assert.equal((await rider('POST', `/rides/${id}/rating`, { rating: 4 })).status, 200)
  assert.equal((await rider('POST', `/rides/${id}/rating`, { rating: 1 })).status, 409)
  assert.equal((await driver('GET', '/auth/me')).body.user.driver.rating, 4)

  const { body: earnings } = await driver('GET', '/driver/earnings')
  assert.equal(earnings.total, fare)
  assert.equal((await rider('GET', '/rides')).body.total, 1)
})

test('only one driver can take a ride', async () => {
  const rider = await signUp()
  const drivers = [await onlineDriver(), await onlineDriver(), await onlineDriver()]
  const { body } = await rider('POST', '/rides', trip)

  const results = await Promise.all(
    drivers.map((driver) => driver('PATCH', `/driver/rides/${body.ride._id}/accept`)),
  )
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409])
})

test('nobody can be in two rides at once', async () => {
  const [first, second] = [await signUp(), await signUp()]
  const driver = await onlineDriver()

  const bookings = await Promise.all([first('POST', '/rides', trip), first('POST', '/rides', trip)])
  assert.deepEqual(bookings.map((r) => r.status).sort(), [201, 409])

  const a = bookings.find((r) => r.status === 201).body.ride
  const b = (await second('POST', '/rides', trip)).body.ride
  const accepts = await Promise.all([a, b].map((r) => driver('PATCH', `/driver/rides/${r._id}/accept`)))
  assert.deepEqual(accepts.map((r) => r.status).sort(), [200, 409])
  assert.equal((await driver('PATCH', '/driver/status', { isOnline: false })).status, 409)
})

test('drivers only see nearby requests for their vehicle', async () => {
  const rider = await signUp()
  const bike = await onlineDriver('bike')
  const farAuto = await onlineDriver()
  await farAuto('PATCH', '/driver/status', { isOnline: true, coordinates: [80.1921, 26.4503] })

  await rider('POST', '/rides', trip)
  assert.equal((await bike('GET', '/driver/requests')).body.requests.length, 0)
  assert.equal((await farAuto('GET', '/driver/requests')).body.requests.length, 0)
})

test('roles are enforced', async () => {
  const rider = await signUp({ role: 'admin' })
  assert.equal(rider.user.role, 'rider', 'cannot sign up as admin')
  assert.equal((await rider('GET', '/admin/summary')).status, 403)
  assert.equal((await rider('GET', '/driver/requests')).status, 403)
  assert.equal((await api()('GET', '/rides')).status, 401)

  const stranger = await signUp()
  const { body } = await rider('POST', '/rides', trip)
  assert.equal((await stranger('GET', `/rides/${body.ride._id}`)).status, 404)
  assert.equal((await stranger('PATCH', `/rides/${body.ride._id}/cancel`)).status, 409)
})

test('admin verifies a driver before they can go online', async () => {
  const driver = await signUp({ role: 'driver', vehicleType: 'car', vehicleNumber: 'up 78 zz 9999' })
  assert.equal(driver.user.driver.vehicleNumber, 'UP78ZZ9999')
  const goOnline = { isOnline: true, coordinates: station.coordinates }
  assert.equal((await driver('PATCH', '/driver/status', goOnline)).status, 403)

  await userModel.create({ name: 'Admin', email: 'a@example.com', phone: '8000000000', password: 'long-enough', role: 'admin' })
  const { cookie } = await api()('POST', '/auth/login', { email: 'a@example.com', password: 'long-enough' })
  const admin = api(cookie)
  const { body } = await admin('GET', '/admin/drivers')
  await admin('PATCH', `/admin/drivers/${body.drivers[0]._id}/verify`, { isVerified: true })

  assert.equal((await driver('PATCH', '/driver/status', goOnline)).status, 200)
  const summary = await admin('GET', '/admin/summary')
  assert.deepEqual(summary.body.drivers, { online: 1, pending: 0 })
})

test('bad input is rejected', async () => {
  const rider = await signUp()
  const delhi = { name: 'Delhi', coordinates: [77.2, 28.6] }
  assert.equal((await rider('POST', '/rides', { ...trip, drop: delhi })).status, 400)
  assert.equal((await rider('POST', '/rides', { ...trip, drop: station })).status, 400)
  assert.equal((await rider('POST', '/rides', { ...trip, vehicleType: 'toString' })).status, 400)
  assert.equal((await rider('POST', '/rides')).status, 400)
  assert.equal((await rider('GET', '/rides/not-an-id')).status, 400)
  assert.equal((await api()('POST', '/auth/login', { email: { $gt: '' }, password: 'x' })).status, 400)
})

test('rider gets the driver location live', async () => {
  const rider = await signUp()
  const driver = await onlineDriver()
  const open = (who) => connect(url, { transports: ['websocket'], extraHeaders: { cookie: who.cookie } })
  const sockets = [open(rider), open(driver)]
  const [riderSocket, driverSocket] = sockets

  try {
    await Promise.all(sockets.map((s) => once(s, 'connect')))
    const { body } = await rider('POST', '/rides', trip)
    const update = once(riderSocket, 'ride:update')
    await driver('PATCH', `/driver/rides/${body.ride._id}/accept`)
    assert.equal((await update)[0].status, 'ACCEPTED')

    const moved = once(riderSocket, 'ride:location')
    driverSocket.emit('driver:location', ['bad', 1])
    driverSocket.emit('driver:location', [80.351, 26.456])
    assert.deepEqual((await moved)[0].coordinates, [80.351, 26.456])
  } finally {
    sockets.forEach((s) => s.disconnect())
  }
})

test('night rides cost 25% more', () => {
  const day = new Date('2026-01-10T12:00:00+05:30')
  const night = new Date('2026-01-10T23:00:00+05:30')
  assert.equal(calculateFare('auto', 10, 30, day), 155)
  assert.equal(calculateFare('auto', 10, 30, night), 194)
  assert.equal(calculateFare('bike', 0.5, 2, day), 30)
})

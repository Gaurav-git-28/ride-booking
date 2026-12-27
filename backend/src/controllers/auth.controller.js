import jwt from 'jsonwebtoken'
import driverModel from '../models/driver.model.js'
import userModel from '../models/user.model.js'
import { HttpError } from '../middlewares/error.middleware.js'

const THREE_DAYS = 3 * 24 * 60 * 60 * 1000
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.COOKIE_SECURE === 'true',
}

function sendLogin(res, status, message, user, driver) {
  const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '3d',
  })
  res.cookie('token', token, { ...cookieOptions, maxAge: THREE_DAYS })
  res.status(status).json({ message, user: toProfile(user, driver) })
}

const toProfile = (user, driver) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  ...(driver && { driver: driver.summary() }),
})

const findDriver = (user) => (user.role === 'driver' ? driverModel.findOne({ user: user._id }) : null)

export async function register(req, res) {
  const { name, email, phone, password, role, vehicleType, vehicleNumber } = req.body ?? {}

  // Never take the role straight from the body, or anyone could sign up as admin.
  const user = new userModel({
    name,
    email,
    phone,
    password,
    role: role === 'driver' ? 'driver' : 'rider',
  })

  let driver = null
  if (user.role === 'driver') {
    driver = new driverModel({ user: user._id, vehicleType, vehicleNumber })
    await driver.validate()
  }

  await user.save()
  if (driver) {
    try {
      await driver.save()
    } catch (err) {
      // don't leave a driver account behind without its vehicle
      await userModel.deleteOne({ _id: user._id })
      throw err
    }
  }

  sendLogin(res, 201, 'Account created', user, driver)
}

export async function login(req, res) {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'Email and password are required')
  }

  const user = await userModel.findOne({ email: email.trim().toLowerCase() }).select('+password')
  if (!user || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Email or password is incorrect')
  }
  sendLogin(res, 200, 'Logged in', user, await findDriver(user))
}

export function logout(req, res) {
  res.clearCookie('token', cookieOptions)
  res.json({ message: 'Logged out' })
}

export async function getMe(req, res) {
  const user = await userModel.findById(req.user.id)
  if (!user) throw new HttpError(401, 'Please log in to continue')
  res.json({ user: toProfile(user, await findDriver(user)) })
}

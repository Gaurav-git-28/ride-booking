export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const duplicateMessages = {
  email: 'An account with this email already exists',
  phone: 'An account with this phone number already exists',
  vehicleNumber: 'This vehicle is already registered',
  rider: 'You already have a ride in progress',
  driver: 'Finish your current ride first',
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  if (err.name === 'ValidationError') {
    const [first] = Object.values(err.errors)
    return res.status(400).json({ message: first.message })
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}` })
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0]
    return res.status(409).json({ message: duplicateMessages[field] || 'Already exists' })
  }

  // body-parser errors carry their own 4xx status
  const status = err.status || 500
  if (status === 500) console.error(err)
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : err.message })
}

import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cookieParser from 'cookie-parser'
import authRouter from './routes/auth.routes.js'
import rideRouter from './routes/ride.routes.js'
import driverRouter from './routes/driver.routes.js'
import adminRouter from './routes/admin.routes.js'
import placeRouter from './routes/place.routes.js'
import { errorHandler } from './middlewares/error.middleware.js'

const app = express()

app.disable('x-powered-by')
app.use(express.json({ limit: '20kb' }))
app.use(cookieParser())

app.use('/api/auth', authRouter)
app.use('/api/places', placeRouter)
app.use('/api/rides', rideRouter)
app.use('/api/driver', driverRouter)
app.use('/api/admin', adminRouter)
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }))

// After `npm run build` the API also serves the frontend.
const dist = fileURLToPath(new URL('../../frontend/dist', import.meta.url))
if (existsSync(dist)) {
  app.use(express.static(dist))
  app.get('/{*page}', (req, res) => res.sendFile(path.join(dist, 'index.html')))
}

app.use(errorHandler)

export default app

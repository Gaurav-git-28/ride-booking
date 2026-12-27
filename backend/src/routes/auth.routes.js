import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { getMe, login, logout, register } from '../controllers/auth.controller.js'
import { authUser } from '../middlewares/auth.middleware.js'

const router = Router()

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: { message: 'Too many attempts, try again in a few minutes' },
})

router.post('/register', limiter, register)
router.post('/login', limiter, login)
router.post('/logout', logout)
router.get('/me', authUser, getMe)

export default router

import { Router } from 'express'
import * as driver from '../controllers/driver.controller.js'
import { allowRoles, authUser } from '../middlewares/auth.middleware.js'

const router = Router()

router.use(authUser, allowRoles('driver'))

router.patch('/status', driver.setOnline)
router.get('/requests', driver.getRequests)
router.get('/earnings', driver.getEarnings)
router.patch('/rides/:rideId/accept', driver.acceptRide)
router.patch('/rides/:rideId/arrived', driver.markArrived)
router.patch('/rides/:rideId/start', driver.startRide)
router.patch('/rides/:rideId/complete', driver.completeRide)

export default router

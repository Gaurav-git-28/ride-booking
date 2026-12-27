import { Router } from 'express'
import * as admin from '../controllers/admin.controller.js'
import { allowRoles, authUser } from '../middlewares/auth.middleware.js'

const router = Router()

router.use(authUser, allowRoles('admin'))

router.get('/summary', admin.getSummary)
router.get('/rides', admin.getAllRides)
router.get('/drivers', admin.getDrivers)
router.patch('/drivers/:driverId/verify', admin.verifyDriver)

export default router

import { Router } from 'express'
import * as rides from '../controllers/ride.controller.js'
import { allowRoles, authUser } from '../middlewares/auth.middleware.js'

const router = Router()

router.use(authUser)

router.post('/estimate', allowRoles('rider'), rides.estimateRide)
router.post('/', allowRoles('rider'), rides.createRide)
router.get('/', allowRoles('rider', 'driver'), rides.getMyRides)
router.get('/active', allowRoles('rider', 'driver'), rides.getActiveRide)
router.get('/:rideId', rides.getRideById)
router.patch('/:rideId/cancel', allowRoles('rider', 'driver'), rides.cancelRide)
router.post('/:rideId/rating', allowRoles('rider'), rides.rateRide)

export default router

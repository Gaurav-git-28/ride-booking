import { Router } from 'express'
import { searchPlaces } from '../controllers/place.controller.js'

const router = Router()

router.get('/', searchPlaces)

export default router

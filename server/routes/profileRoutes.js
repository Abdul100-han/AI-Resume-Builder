import { Router } from 'express'
import { getProfile, saveProfile } from '../controllers/profileController.js'
import { protect, studentOnly } from '../middleware/auth.js'

const router = Router()

router.use(protect, studentOnly)
router.get('/', getProfile)
router.put('/', saveProfile)

export default router

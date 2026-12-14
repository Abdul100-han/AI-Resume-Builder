import { Router } from 'express'
import { matchJobs, matchOneJob } from '../controllers/matchController.js'
import { protect, studentOnly } from '../middleware/auth.js'

const router = Router()

router.use(protect, studentOnly)
router.get('/', matchJobs)
router.get('/:id', matchOneJob)

export default router

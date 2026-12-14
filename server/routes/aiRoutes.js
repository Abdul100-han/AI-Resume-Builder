import { Router } from 'express'
import { generateExperienceBullets, generateSummary } from '../controllers/aiController.js'
import { protect, studentOnly } from '../middleware/auth.js'

const router = Router()

router.use(protect, studentOnly)
router.post('/summary', generateSummary)
router.post('/experience-bullets', generateExperienceBullets)

export default router

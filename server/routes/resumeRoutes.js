import { Router } from 'express'
import {
  createResume,
  deleteResume,
  getResumeById,
  getResumes,
  syncResume,
  updateResume,
} from '../controllers/resumeController.js'
import { protect, studentOnly } from '../middleware/auth.js'

const router = Router()
const student = [protect, studentOnly]

router.get('/', student, getResumes)
router.post('/', student, createResume)
router.put('/sync', student, syncResume)
router.post('/sync', student, syncResume)
// Public: share links (/my-resume/:id/view) open without signing in.
router.get('/:id', getResumeById)
router.put('/:id', student, updateResume)
router.delete('/:id', student, deleteResume)

export default router

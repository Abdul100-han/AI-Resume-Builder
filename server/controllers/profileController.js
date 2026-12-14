import {
  normalizeStudentProfile,
  publicStudent,
  skillsFromSummary,
  splitName,
  validateStudentProfile,
} from '../lib/studentProfile.js'
import { findUserById, updateUser } from '../lib/userStore.js'

// Routes run protect + studentOnly first: req.user is the signed-in student.
// publicStudent() reads the id from `_id`; pass the Supabase uuid through explicitly.
const respond = (user) => ({ ...publicStudent(user), id: user?.id })

export const getProfile = async (req, res) => {
  try {
    const user = await findUserById(req.user.id)
    if (!user) return res.status(401).json({ message: 'Not authorized' })
    return res.json(respond(user))
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

export const saveProfile = async (req, res) => {
  try {
    const studentProfile = normalizeStudentProfile(req.body)
    const message = validateStudentProfile(studentProfile)
    if (message) {
      return res.status(400).json({ message })
    }

    const user = await findUserById(req.user.id)
    if (!user) return res.status(401).json({ message: 'Not authorized' })

    const { firstName, lastName } = splitName(studentProfile.fullName)
    const currentInfo = user.personalInfo || {}
    const primaryRole = studentProfile.targetRoles.split(',')[0].trim()

    const changes = {
      name: studentProfile.fullName,
      studentProfile,
      personalInfo: {
        ...currentInfo,
        firstName,
        lastName,
        jobTitle: primaryRole || currentInfo.jobTitle || '',
      },
    }

    // Seed the skills list from the profile summary only if the student has none yet.
    const parsedSkills = skillsFromSummary(studentProfile.skillsSummary)
    if (parsedSkills.length && !(user.skills || []).length) {
      changes.skills = parsedSkills
    }

    const saved = await updateUser(user.id, changes)
    return res.json(respond(saved))
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

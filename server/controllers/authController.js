import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { getSupabase } from '../config/db.js'
import { INSTITUTION, publicStudent } from '../lib/studentProfile.js'
import { isValidYear } from '../../shared/years.js'
import {
  findCredentialsByEmail,
  findUserById,
  insertUser,
  normalizeEmail,
  updateUser,
} from '../lib/userStore.js'

const MIN_PASSWORD = 8
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Compared against when the email is unknown, so a failed login takes the same
// time whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  })

// The user object every auth response returns. Never includes the password hash.
export const authUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
})

const session = (user) => ({ token: signToken(user), user: authUser(user) })

// Create the admin from server/.env on first start. If that email already exists, nothing changes.
export async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) {
    console.warn('ADMIN_EMAIL or ADMIN_PASSWORD is missing. No admin user was created.')
    return
  }

  const supabase = getSupabase()
  const { data: existing, error: findError } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle()
  if (findError) throw new Error(`Could not check admin user: ${findError.message}`)
  if (existing) return

  const hashed = await bcrypt.hash(password, 10)
  const { error: insertError } = await supabase.from('users').insert({
    name: process.env.ADMIN_NAME || 'Admin',
    email,
    password: hashed,
    role: 'admin',
  })
  // 23505 = unique violation: another process created the admin at the same moment.
  if (insertError && insertError.code !== '23505') {
    throw new Error(`Could not create admin user: ${insertError.message}`)
  }
  console.log(`Admin user created for ${email}`)
}

// Optional profile details a student can give at sign-up. The full profile is
// validated later on /profile; here only well-formed values are kept.
function signupProfile(body, name, email) {
  const source = body.studentProfile && typeof body.studentProfile === 'object' ? body.studentProfile : body
  const year = String(source.graduationYear || '').trim()
  return {
    fullName: name,
    contactEmail: email,
    institution: String(source.institution || INSTITUTION).trim() || INSTITUTION,
    department: String(source.department || '').trim(),
    academicStatus: ['Final-Year Student', 'Recent Graduate'].includes(source.academicStatus) ? source.academicStatus : '',
    graduationYear: isValidYear(year) ? year : '',
    targetRoles: String(source.targetRoles || '').trim(),
    skillsSummary: String(source.skillsSummary || '').trim(),
  }
}

// Same answer for "email taken" and "email belongs to an admin", so sign-up
// does not say which kind of account an email has.
const REGISTER_CONFLICT = 'We could not create an account with these details. If you already have an account, sign in instead.'

export const register = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim()
    const email = normalizeEmail(req.body.email)
    const password = String(req.body.password || '')

    if (!name) return res.status(400).json({ message: 'Name is required' })
    if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Enter a valid email address' })
    if (password.length < MIN_PASSWORD) {
      return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters` })
    }
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: 'JWT_SECRET is not configured' })
    }

    const hashed = await bcrypt.hash(password, 10)
    const existing = await findCredentialsByEmail(email)

    if (existing) {
      // A student row with no password was created before sign-up existed (seeded or
      // an older passwordless session): registering with that email claims it and keeps
      // its CVs. Anything else (has a password, or is an admin) is a conflict.
      if (existing.role !== 'student' || existing.password) {
        return res.status(409).json({ message: REGISTER_CONFLICT })
      }
      const current = await findUserById(existing.id)
      const claimed = await updateUser(existing.id, {
        password: hashed,
        name: current.name && current.name !== 'Guest' ? current.name : name,
      })
      return res.json(session(claimed))
    }

    let created
    try {
      created = await insertUser({
        name,
        email,
        password: hashed,
        role: 'student',
        studentProfile: signupProfile(req.body, name, email),
      })
    } catch (error) {
      // 23505: someone registered the same email at the same moment.
      if (error.code === '23505') return res.status(409).json({ message: REGISTER_CONFLICT })
      throw error
    }
    return res.status(201).json(session(created))
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

export const login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email)
    const password = String(req.body.password || '')
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: 'JWT_SECRET is not configured' })
    }

    const user = await findCredentialsByEmail(email)
    const matches = await bcrypt.compare(password, user?.password || DUMMY_HASH)
    if (!user?.password || !matches) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    return res.json(session(user))
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

// The signed-in user, with the student profile for students.
export const me = async (req, res) => {
  try {
    const user = await findUserById(req.user.id)
    if (!user) return res.status(401).json({ message: 'Not authorized' })
    return res.json({
      ...authUser(user),
      ...(user.role === 'student' && { studentProfile: publicStudent(user).studentProfile }),
    })
  } catch (error) {
    return res.status(500).json({ message: error.message })
  }
}

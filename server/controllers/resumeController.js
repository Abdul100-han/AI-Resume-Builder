import { randomUUID } from 'crypto'
import { getSupabase } from '../config/db.js'
import { profileSeed } from '../lib/studentProfile.js'
import { isUuid, resumeFromRow, resumeToRow, unwrap } from '../lib/mappers.js'
import { findUserById, updateUser } from '../lib/userStore.js'
import { isEndBeforeStart, isValidYear, MAX_YEAR, MIN_YEAR, normalizeCvDate } from '../../shared/years.js'

const filled = (item, keys) => keys.some((key) => String(item?.[key] || '').replace(/<[^>]*>/g, '').trim())

// A 400 with a message the CV editor shows as is.
class BadRequest extends Error {
  constructor(message) {
    super(message)
    this.status = 400
  }
}

// CV dates are stored as '' | 'YYYY' | 'YYYY-MM' (see shared/years.js). Older formats
// ('2024-07-01', 'Jun 2024') are converted; anything else, or a year out of range, is refused.
function cvDate(value, label) {
  const normalized = normalizeCvDate(value)
  if (normalized === null) {
    throw new BadRequest(
      `${label}: "${String(value).slice(0, 30)}" is not a valid date. Choose a year between ${MIN_YEAR} and ${MAX_YEAR}.`
    )
  }
  return normalized
}

// Normalizes startDate/endDate on each entry and refuses an end date before the start.
function withDateRange(items, section, nameOf) {
  return items.map((item, index) => {
    const label = `${section} "${String(nameOf(item) || '').trim() || `#${index + 1}`}"`
    const startDate = cvDate(item.startDate, `${label} start date`)
    const endDate = cvDate(item.endDate, `${label} end date`)
    if (isEndBeforeStart(startDate, endDate)) {
      throw new BadRequest(`${label}: the end date is before the start date.`)
    }
    return { ...item, startDate, endDate }
  })
}

const cleanSkills = (skills = []) =>
  (Array.isArray(skills) ? skills : [])
    .map((skill) => {
      const name = typeof skill === 'string' ? skill : skill?.name
      return {
        name: String(name || '').trim(),
        rating: Number(skill?.rating) || 0,
      }
    })
    .filter((skill) => skill.name)

const cleanEducation = (items) => withDateRange(
  (Array.isArray(items) ? items : [])
    .map((item) => ({
      universityName: item?.universityName || '',
      degree: item?.degree || '',
      major: item?.major || '',
      startDate: item?.startDate || '',
      endDate: item?.endDate || '',
      description: item?.description || '',
    }))
    .filter((item) => filled(item, ['universityName', 'degree', 'major', 'description'])),
  'Education',
  (item) => item.universityName || item.degree
)

const cleanExperience = (items) => withDateRange(
  (Array.isArray(items) ? items : [])
    .map((item) => ({
      title: item?.title || '',
      companyName: item?.companyName || '',
      city: item?.city || '',
      state: item?.state || '',
      startDate: item?.startDate || '',
      endDate: item?.currentlyWorking ? '' : item?.endDate || '',
      currentlyWorking: Boolean(item?.currentlyWorking),
      workSummery: item?.workSummery || '',
    }))
    .filter((item) => filled(item, ['title', 'companyName', 'workSummery'])),
  'Experience',
  (item) => item.title || item.companyName
)

const cleanCertifications = (items) =>
  (Array.isArray(items) ? items : [])
    .map((item) => ({
      name: item?.name || '',
      issuer: item?.issuer || '',
      date: item?.date || '',
      credentialId: item?.credentialId || '',
    }))
    .filter((item) => filled(item, ['name', 'issuer', 'credentialId']))
    .map((item, index) => ({
      ...item,
      date: cvDate(item.date, `Certification "${item.name.trim() || `#${index + 1}`}" date`),
    }))

const cleanProjects = (items) => withDateRange(
  (Array.isArray(items) ? items : [])
    .map((item) => ({
      name: item?.name || '',
      role: item?.role || '',
      startDate: item?.startDate || '',
      endDate: item?.endDate || '',
      url: item?.url || '',
      description: item?.description || '',
    }))
    .filter((item) => filled(item, ['name', 'role', 'url', 'description'])),
  'Project',
  (item) => item.name
)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Digits with optional +, spaces, dashes, brackets: +234 803 000 0001, (0803) 000-0001.
const PHONE_RE = /^\+?[\d\s()-]{7,20}$/
const text = (value, max = 200) => String(value ?? '').trim().slice(0, max)

// Referees are either a list of people or the single marker { availableOnRequest: true }
// ("References available on request"). Stored in the one jsonb column, so no extra field.
export const cleanReferees = (items) => {
  const list = Array.isArray(items) ? items : []
  if (list.some((item) => item?.availableOnRequest)) return [{ availableOnRequest: true }]
  return list
    .map((item) => ({
      name: text(item?.name),
      position: text(item?.position),
      organization: text(item?.organization),
      phone: text(item?.phone, 30),
      email: text(item?.email, 120).toLowerCase(),
    }))
    .filter((item) => filled(item, ['name', 'position', 'organization', 'phone', 'email']))
    .slice(0, 5)
    .map((item, index) => {
      const label = `Referee "${item.name || `#${index + 1}`}"`
      if (!item.name) throw new BadRequest(`${label}: add the referee's name.`)
      if (item.email && !EMAIL_RE.test(item.email)) throw new BadRequest(`${label}: "${item.email}" is not a valid email address.`)
      if (item.phone && !PHONE_RE.test(item.phone)) {
        throw new BadRequest(`${label}: "${item.phone}" is not a valid phone number. Use digits, spaces, + or -.`)
      }
      if (!item.phone && !item.email) throw new BadRequest(`${label}: add a phone number or an email address.`)
      return item
    })
}

export const cleanMemberships = (items) =>
  (Array.isArray(items) ? items : [])
    .map((item) => ({
      organization: text(item?.organization),
      membershipType: text(item?.membershipType, 120),
      since: text(item?.since, 4),
      memberId: text(item?.memberId, 60),
    }))
    .filter((item) => filled(item, ['organization', 'membershipType', 'memberId']))
    .slice(0, 10)
    .map((item, index) => {
      const label = `Membership "${item.organization || `#${index + 1}`}"`
      if (!item.organization) throw new BadRequest(`${label}: add the organisation or professional body.`)
      if (item.since && !isValidYear(item.since)) {
        throw new BadRequest(`${label}: "member since" must be a year between ${MIN_YEAR} and ${MAX_YEAR}.`)
      }
      return item
    })

// Hobbies: [{ name }]. Accepts plain strings too; drops blanks and repeats.
export const cleanHobbies = (items) => {
  const seen = new Set()
  return (Array.isArray(items) ? items : [])
    .map((item) => ({ name: text(typeof item === 'string' ? item : item?.name, 60) }))
    .filter((item) => {
      const key = item.name.toLowerCase()
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 15)
}

const TEMPLATES = ['classic', 'modern']
const cleanTemplate = (value) => (TEMPLATES.includes(value) ? value : 'classic')

const notFound = (res) => res.status(404).json({ message: 'Resume not found' })

const resumes = () => getSupabase().from('resumes')

// Write routes run protect + studentOnly first, so req.user is the signed-in student.
// Ownership always comes from that token, never from an email in the request.
const currentStudent = (req) => findUserById(req.user.id)
const signedOut = (res) => res.status(401).json({ message: 'Not authorized' })

// A resume the given student owns, or null. Also used by the AI controller.
export async function findOwnedResume(id, user) {
  if (!user || !isUuid(id)) return null
  const row = unwrap(await resumes().select('*').eq('id', id).eq('user_id', user.id).maybeSingle())
  return resumeFromRow(row)
}

// Keep the student's account in step with their latest CV edits, so job matching
// and new CVs see the same skills, education and experience.
async function mirrorStudent(user, resume, body) {
  if (!user || user.role !== 'student') return

  const changes = {}
  if (body.skills !== undefined) changes.skills = resume.skills
  if (body.education !== undefined) changes.education = resume.education
  if (body.experience !== undefined || body.Experience !== undefined) changes.experience = resume.experience

  const personalKeys = ['firstName', 'lastName', 'phone', 'address', 'jobTitle']
  let profile = null
  if (personalKeys.some((key) => body[key] !== undefined)) {
    changes.personalInfo = {
      firstName: resume.firstName,
      lastName: resume.lastName,
      phone: resume.phone,
      address: resume.address,
      jobTitle: resume.jobTitle,
    }
    const fullName = [resume.firstName, resume.lastName].filter(Boolean).join(' ').trim()
    if (fullName) {
      changes.name = fullName
      profile = { ...(user.studentProfile || {}), fullName }
    }
  }
  if (body.email !== undefined && resume.email) {
    profile = { ...(profile || user.studentProfile || {}), contactEmail: resume.email }
  }
  if (profile) changes.studentProfile = profile

  if (Object.keys(changes).length) await updateUser(user.id, changes)
}

export const createResume = async (req, res) => {
  try {
    const title = String(req.body.title || '').trim()
    if (!title) {
      return res.status(400).json({ message: 'title is required' })
    }

    const user = await currentStudent(req)
    if (!user) return signedOut(res)
    // Pre-fill the new CV from the student profile (name, department, skills, …).
    const seed = profileSeed(user)
    const row = unwrap(await resumes()
      .insert(resumeToRow({
        userId: user.id,
        resumeId: randomUUID(),
        title,
        themeColor: '#0f6b5e',
        template: cleanTemplate(req.body.template),
        firstName: seed?.firstName,
        lastName: seed?.lastName,
        jobTitle: seed?.jobTitle,
        address: seed?.address,
        email: seed?.email,
        summery: seed?.summery,
        experience: [],
        education: seed?.education || [],
        skills: seed?.skills || [],
        // certifications, projects, referees, memberships and hobbies are left to their column
        // defaults ('[]'), so a database that has not run the latest ALTER TABLE can still create CVs.
      }))
      .select('*')
      .single())

    return res.status(201).json(resumeFromRow(row))
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message })
  }
}

export const getResumes = async (req, res) => {
  try {
    const rows = unwrap(await resumes().select('*').eq('user_id', req.user.id).order('updated_at', { ascending: false }))
    return res.json(rows.map(resumeFromRow))
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message })
  }
}

// Public: anyone with the link can view a CV.
export const getResumeById = async (req, res) => {
  try {
    if (!isUuid(req.params.id)) return notFound(res)
    const row = unwrap(await resumes().select('*').eq('id', req.params.id).maybeSingle())
    return row ? res.json(resumeFromRow(row)) : notFound(res)
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message })
  }
}

export const updateResume = async (req, res) => {
  try {
    const user = await currentStudent(req)
    if (!user) return signedOut(res)
    const resume = await findOwnedResume(req.params.id, user)
    if (!resume) return notFound(res)

    const changes = {}
    for (const field of ['title', 'themeColor', 'firstName', 'lastName', 'jobTitle', 'address', 'phone', 'email']) {
      if (req.body[field] !== undefined) changes[field] = req.body[field]
    }
    if (req.body.template !== undefined) changes.template = cleanTemplate(req.body.template)
    if (req.body.summery !== undefined) changes.summery = req.body.summery
    else if (req.body.summary !== undefined) changes.summery = req.body.summary
    if (req.body.experience !== undefined || req.body.Experience !== undefined) {
      changes.experience = cleanExperience(req.body.experience ?? req.body.Experience)
    }
    if (req.body.education !== undefined) changes.education = cleanEducation(req.body.education)
    if (req.body.skills !== undefined) changes.skills = cleanSkills(req.body.skills)
    if (req.body.certifications !== undefined) changes.certifications = cleanCertifications(req.body.certifications)
    if (req.body.projects !== undefined) changes.projects = cleanProjects(req.body.projects)
    if (req.body.referees !== undefined) changes.referees = cleanReferees(req.body.referees)
    if (req.body.memberships !== undefined) changes.memberships = cleanMemberships(req.body.memberships)
    if (req.body.hobbies !== undefined) changes.hobbies = cleanHobbies(req.body.hobbies)

    if (!Object.keys(changes).length) return res.json(resume)

    const row = unwrap(await resumes()
      .update(resumeToRow(changes))
      .eq('id', resume.id)
      .select('*')
      .single())
    const saved = resumeFromRow(row)

    await mirrorStudent(user, saved, req.body)
    return res.json(saved)
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message })
  }
}

export const deleteResume = async (req, res) => {
  try {
    if (!isUuid(req.params.id)) return notFound(res)

    const rows = unwrap(await resumes().delete().eq('id', req.params.id).eq('user_id', req.user.id).select('id'))
    return rows.length ? res.json({ message: 'Resume deleted' }) : notFound(res)
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message })
  }
}

// Create-or-replace a CV by its client-side resumeId, and copy its details onto the student.
export const syncResume = async (req, res) => {
  try {
    const resumeId = String(req.body.resumeId || '').trim()
    if (!resumeId) {
      return res.status(400).json({ message: 'resumeId is required' })
    }

    const skills = cleanSkills(req.body.skills)
    const education = cleanEducation(req.body.education)
    const experience = cleanExperience(req.body.experience ?? req.body.Experience)
    const certifications = cleanCertifications(req.body.certifications)
    const projects = cleanProjects(req.body.projects)
    const personalInfo = {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      phone: req.body.phone,
      address: req.body.address,
      jobTitle: req.body.jobTitle,
    }

    let user = await currentStudent(req)
    if (!user) return signedOut(res)
    user = await updateUser(user.id, {
      name: req.body.name || user.name,
      skills,
      education,
      experience,
      personalInfo,
    })

    const row = unwrap(await resumes()
      .upsert(resumeToRow({
        userId: user.id,
        resumeId,
        title: req.body.title || 'Untitled Resume',
        themeColor: req.body.themeColor,
        ...(req.body.template !== undefined && { template: cleanTemplate(req.body.template) }),
        ...personalInfo,
        email: req.body.contactEmail,
        summery: req.body.summery ?? req.body.summary,
        experience,
        education,
        skills,
        certifications,
        projects,
        // Only written when sent, so a sync from an older client never blanks these sections.
        ...(req.body.referees !== undefined && { referees: cleanReferees(req.body.referees) }),
        ...(req.body.memberships !== undefined && { memberships: cleanMemberships(req.body.memberships) }),
        ...(req.body.hobbies !== undefined && { hobbies: cleanHobbies(req.body.hobbies) }),
      }), { onConflict: 'user_id,resume_id' })
      .select('*')
      .single())

    return res.json(resumeFromRow(row))
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message })
  }
}

import { AiError, generateText } from '../lib/gemini.js'
import {
  buildBulletsPrompt,
  buildSummaryPrompt,
  bulletsToHtml,
  cleanSummary,
  cvFacts,
  hasSummaryMaterial,
  mergeDraft,
} from '../lib/aiPrompts.js'
import { findUserById } from '../lib/userStore.js'
import { findOwnedResume } from './resumeController.js'

// Routes run protect + studentOnly first. A student can only ask for help with a CV
// they own; `draft` carries edits made in the editor but not saved yet.
async function ownedCv(req) {
  const user = await findUserById(req.user.id)
  const resume = await findOwnedResume(req.body?.resumeId, user)
  if (!resume) throw new AiError(404, 'Resume not found')
  return { user, cv: mergeDraft(resume, req.body?.draft) }
}

const fail = (res, error) => {
  if (!(error instanceof AiError)) console.error('[ai] Unexpected error', error)
  return res.status(error.status || 500).json({ message: error.message })
}

// POST /api/ai/summary { resumeId, draft? } -> { summary }
export const generateSummary = async (req, res) => {
  try {
    const { user, cv } = await ownedCv(req)
    const facts = cvFacts(cv, user.studentProfile)
    if (!hasSummaryMaterial(facts)) {
      return res.status(400).json({
        message: 'Add a job title, skills, education or experience to this CV first, so the summary has something true to say.',
      })
    }

    const summary = cleanSummary(await generateText(buildSummaryPrompt(facts)))
    if (summary.split(/\s+/).length < 12) {
      console.error('[ai] Summary too short', { summary })
      throw new AiError(502, 'Gemini returned an unusable summary. Try again.')
    }
    return res.json({ summary })
  } catch (error) {
    return fail(res, error)
  }
}

const BULLETS_SCHEMA = { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 8 }

// POST /api/ai/experience-bullets { resumeId, index, draft? } -> { html }
export const generateExperienceBullets = async (req, res) => {
  try {
    const { user, cv } = await ownedCv(req)
    const index = Number(req.body?.index)
    const entry = Number.isInteger(index) ? cv.experience?.[index] : null
    if (!String(entry?.title || '').trim()) {
      return res.status(400).json({ message: 'Add the position title for this role first.' })
    }

    const text = await generateText(buildBulletsPrompt(entry, cvFacts(cv, user.studentProfile)), {
      json: true,
      schema: BULLETS_SCHEMA,
    })
    let items
    try {
      items = JSON.parse(text)
    } catch {
      console.error('[ai] Bullets were not JSON', { text: text.slice(0, 200) })
      throw new AiError(502, 'Gemini returned bullets in an unexpected format. Try again.')
    }
    const html = bulletsToHtml(items)
    if (!html) throw new AiError(502, 'Gemini returned no bullet points. Try again.')
    return res.json({ html })
  } catch (error) {
    return fail(res, error)
  }
}

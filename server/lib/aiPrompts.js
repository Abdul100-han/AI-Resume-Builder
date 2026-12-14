// Prompts for AI writing help, built from the student's own CV and profile.
// Pure functions (no network), so they are unit-tested in aiPrompts.test.js.
import { formatCvDate } from '../../shared/years.js'

const plain = (value) => String(value ?? '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .trim()

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trim()}…` : text)
const list = (value) => (Array.isArray(value) ? value : [])
const join = (parts, sep = ', ') => parts.map(plain).filter(Boolean).join(sep)

const dateRange = (start, end, current) => {
  const range = [formatCvDate(start), current ? 'Present' : formatCvDate(end)].filter(Boolean).join(' – ')
  return range ? ` (${range})` : ''
}

// Fields a client may send as unsaved edits; anything else in the draft is ignored.
const DRAFT_TEXT = ['firstName', 'lastName', 'jobTitle', 'summery']
const DRAFT_LISTS = ['skills', 'education', 'experience', 'projects', 'certifications']

// What the student sees in the editor right now: the saved CV with any unsaved edits on top.
export function mergeDraft(resume, draft) {
  const merged = { ...resume }
  if (!draft || typeof draft !== 'object') return merged
  for (const key of DRAFT_TEXT) {
    if (typeof draft[key] === 'string') merged[key] = draft[key]
  }
  for (const key of DRAFT_LISTS) {
    if (Array.isArray(draft[key])) merged[key] = draft[key].slice(0, 20)
  }
  return merged
}

// The CV as short labelled lines. Every value is plain text and length-limited, so a
// long or HTML-heavy CV cannot blow up the prompt.
export function cvFacts(resume = {}, profile = {}) {
  const lines = []
  const add = (label, value) => {
    const text = clip(plain(value), 600)
    if (text) lines.push(`${label}: ${text}`)
  }

  add('Target role', resume.jobTitle || String(profile.targetRoles || '').split(',')[0])
  add('Other roles of interest', profile.targetRoles)
  add('Academic status', profile.academicStatus)
  add('Department / programme', profile.department)
  add('Institution', profile.institution)
  add('Graduation year', profile.graduationYear)

  const skills = join(list(resume.skills).map((s) => (typeof s === 'string' ? s : s?.name)))
  add('Skills', skills || profile.skillsSummary)

  list(resume.education).slice(0, 5).forEach((e) => {
    const study = join([e?.degree, e?.major], ' in ')
    add('Education', `${join([study, e?.universityName], ', ')}${dateRange(e?.startDate, e?.endDate)}${e?.description ? `. ${plain(e.description)}` : ''}`)
  })

  list(resume.experience).slice(0, 6).forEach((e) => {
    const where = join([e?.companyName, e?.city, e?.state])
    const head = `${plain(e?.title) || 'Role'}${where ? ` at ${where}` : ''}${dateRange(e?.startDate, e?.endDate, e?.currentlyWorking)}`
    add('Experience', `${head}${e?.workSummery ? `. ${clip(plain(e.workSummery), 400)}` : ''}`)
  })

  list(resume.projects).slice(0, 5).forEach((p) => {
    add('Project', `${plain(p?.name) || 'Project'}${p?.role ? ` (${plain(p.role)})` : ''}${p?.description ? `: ${clip(plain(p.description), 300)}` : ''}`)
  })

  list(resume.certifications).slice(0, 6).forEach((c) => {
    add('Certification', `${join([c?.name, c?.issuer], ' — ')}${c?.date ? ` (${formatCvDate(c.date)})` : ''}`)
  })

  add('Existing summary draft', resume.summery)
  return lines
}

// Enough to write something true: a target role, or at least some skills / education / experience.
export function hasSummaryMaterial(facts) {
  return facts.some((line) => /^(Target role|Skills|Education|Experience|Project|Department)/.test(line))
}

export function buildSummaryPrompt(facts) {
  return [
    'You are helping a student or recent graduate of a Nigerian polytechnic write the Professional Summary section of their CV.',
    '',
    'Write ONE professional summary using only the CV facts below.',
    'Rules:',
    '- 3 to 4 sentences, 50 to 90 words, one plain-text paragraph.',
    '- CV style: no "I", "my", or the person\'s name.',
    '- Open with who they are (level, field, institution if given) and the role they are targeting.',
    '- Do not name a country, city or institution unless it appears in the facts.',
    '- Mention their most relevant skills and one or two concrete points from their experience, projects or certifications.',
    '- Do not invent employers, figures, awards, years of experience or skills that are not in the facts.',
    '- No heading, bullet points, quotation marks or markdown.',
    '- If an "Existing summary draft" is given, improve it and keep its facts.',
    '',
    'CV facts:',
    ...facts.map((line) => `- ${line}`),
  ].join('\n')
}

// Model output -> one clean paragraph (drops markdown, a "Summary:" label, wrapping quotes).
export function cleanSummary(text) {
  return String(text ?? '')
    .replace(/```[a-z]*|```/gi, '')
    .replace(/^\s*(\*\*)?(professional\s+)?summary(\*\*)?\s*:\s*/i, '')
    .replace(/[*_#>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["“'](.*)["”']$/s, '$1')
    .trim()
}

export function buildBulletsPrompt(entry, facts) {
  const where = join([entry?.companyName, entry?.city, entry?.state])
  return [
    'You are helping a student or recent graduate of a Nigerian polytechnic describe one role on their CV.',
    '',
    `Role: ${plain(entry?.title)}${where ? ` at ${where}` : ''}${dateRange(entry?.startDate, entry?.endDate, entry?.currentlyWorking)}`,
    entry?.workSummery ? `What they wrote so far: ${clip(plain(entry.workSummery), 600)}` : '',
    '',
    'Write 4 to 6 CV bullet points for this role.',
    'Rules:',
    '- Start each with a strong past-tense verb (present tense if the role is current).',
    '- One line each, at most 25 words. No "I".',
    '- Use only skills and duties that fit the role and the facts below; do not invent figures, employers or awards.',
    '- Return a JSON array of strings only.',
    '',
    'Other CV facts:',
    ...facts.filter((line) => !line.startsWith('Existing summary')).map((line) => `- ${line}`),
  ].filter((line) => line !== null).join('\n')
}

const escapeHtml = (text) => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

// Model JSON -> safe <ul><li> HTML. The HTML is built here, never taken from the model,
// because CVs are shown on public share pages.
export function bulletsToHtml(items) {
  const bullets = list(items)
    .map((item) => plain(typeof item === 'string' ? item : item?.text).replace(/^[-•*\d.)\s]+/, ''))
    .filter(Boolean)
    .slice(0, 8)
  if (!bullets.length) return ''
  return `<ul>${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
}

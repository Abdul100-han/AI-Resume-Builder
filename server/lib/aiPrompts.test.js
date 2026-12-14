import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildBulletsPrompt, buildSummaryPrompt, bulletsToHtml, cleanSummary, cvFacts, hasSummaryMaterial, mergeDraft,
} from './aiPrompts.js'
import { AiError, generateText } from './gemini.js'

const resume = {
  jobTitle: 'Junior Software Developer',
  skills: [{ name: 'React' }, { name: 'Node.js' }],
  education: [{ universityName: 'Kano State Polytechnic', degree: 'HND', major: 'Computer Science', startDate: '2024', endDate: '2026' }],
  experience: [{ title: 'SIWES Trainee', companyName: 'Arewa Tech', startDate: 'Jun 2024', endDate: '2024-11', workSummery: '<ul><li>Built <b>forms</b></li></ul>' }],
  projects: [{ name: 'Result portal', role: 'Developer', description: 'Student results online' }],
  certifications: [{ name: 'Google IT Support', issuer: 'Coursera', date: '2024-07-01' }],
  summery: '',
}
const profile = { department: 'Computer Science', academicStatus: 'Final-Year Student', institution: 'Kano State Polytechnic', graduationYear: '2026' }

test('summary prompt uses the whole CV, not just the job title', () => {
  const prompt = buildSummaryPrompt(cvFacts(resume, profile))
  for (const fact of ['Junior Software Developer', 'React, Node.js', 'HND in Computer Science', 'SIWES Trainee at Arewa Tech',
    'Jun 2024 – Nov 2024', 'Built forms', 'Result portal', 'Google IT Support — Coursera (Jul 2024)', 'Final-Year Student', 'Graduation year: 2026']) {
    assert.ok(prompt.includes(fact), `prompt should include "${fact}"`)
  }
  assert.ok(!prompt.includes('<li>'), 'HTML is stripped')
})

test('an empty CV has no material for a summary', () => {
  assert.equal(hasSummaryMaterial(cvFacts({}, {})), false)
  assert.equal(hasSummaryMaterial(cvFacts({ jobTitle: 'Accountant' }, {})), true)
})

test('unsaved editor edits override the saved CV, unknown fields are ignored', () => {
  const merged = mergeDraft(resume, { jobTitle: 'Web Developer', skills: [{ name: 'PHP' }], userId: 'someone-else' })
  assert.equal(merged.jobTitle, 'Web Developer')
  assert.deepEqual(merged.skills, [{ name: 'PHP' }])
  assert.equal(merged.userId, undefined)
})

test('cleanSummary removes labels, markdown and quotes', () => {
  assert.equal(cleanSummary('**Professional Summary:** "Motivated   developer."'), 'Motivated developer.')
  assert.equal(cleanSummary('```\nText here\n```'), 'Text here')
})

test('bullets are rebuilt as escaped HTML', () => {
  assert.equal(bulletsToHtml(['- Built <script>x</script> pages', 'Fixed bugs']),
    '<ul><li>Built x pages</li><li>Fixed bugs</li></ul>')
  assert.equal(bulletsToHtml(['Cut costs < 5% & "more"']),
    '<ul><li>Cut costs &lt; 5% &amp; &quot;more&quot;</li></ul>')
  assert.equal(bulletsToHtml([]), '')
  assert.ok(buildBulletsPrompt(resume.experience[0], cvFacts(resume, profile)).includes('SIWES Trainee at Arewa Tech'))
})

test('a missing API key is a clear 503, not a silent empty result', async () => {
  const saved = { ...process.env }
  delete process.env.GEMINI_API_KEY
  delete process.env.GOOGLE_AI_API_KEY
  delete process.env.VITE_GOOGLE_AI_API_KEY
  try {
    await assert.rejects(generateText('hello'), (error) => error instanceof AiError && error.status === 503 && /GEMINI_API_KEY/.test(error.message))
  } finally {
    Object.assign(process.env, saved)
  }
})

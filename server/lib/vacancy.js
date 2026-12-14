// How students apply for a vacancy: an online link, an email, and/or contact details,
// plus location and closing date. Pure functions, tested in vacancy.test.js.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const text = (value, max) => String(value ?? '').trim().slice(0, max)

// Only absolute http(s) links with a real host. Rejects javascript:, data:, mailto:,
// relative paths and anything URL() cannot parse. Returns the normalized URL, '' when
// empty, or null when invalid.
export function safeHttpUrl(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  if (raw.length > 500 || /\s/.test(raw)) return null
  let url
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (!url.hostname || !(url.hostname.includes('.') || url.hostname === 'localhost')) return null
  if (url.username || url.password) return null
  return url.href
}

export const isEmail = (value) => EMAIL_RE.test(String(value ?? '').trim())

// 'YYYY-MM-DD' that is a real calendar date, '' when empty, or null when invalid.
export function closingDate(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const [, y, m, d] = match.map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null
  return `${match[1]}-${match[2]}-${match[3]}`
}

export const APPLICATION_FIELDS = ['location', 'applicationUrl', 'applicationEmail', 'applicationContact', 'closingDate']

// Cleans the application fields present in `body` (absent fields stay absent, for updates).
// Returns { values, error }. Empty values become null so the database stores NULL.
export function cleanApplication(body = {}) {
  const values = {}
  const has = (key) => body[key] !== undefined

  if (has('location')) values.location = text(body.location, 120) || null
  if (has('applicationUrl')) {
    const url = safeHttpUrl(body.applicationUrl)
    if (url === null) {
      return { error: 'The application link must be a full web address starting with http:// or https:// (for example https://company.com/careers).' }
    }
    values.applicationUrl = url || null
  }
  if (has('applicationEmail')) {
    const email = text(body.applicationEmail, 160).toLowerCase()
    if (email && !isEmail(email)) return { error: `"${email}" is not a valid application email address.` }
    values.applicationEmail = email || null
  }
  if (has('applicationContact')) values.applicationContact = text(body.applicationContact, 300) || null
  if (has('closingDate')) {
    const date = closingDate(body.closingDate)
    if (date === null) return { error: 'The closing date is not a valid date.' }
    values.closingDate = date || null
  }
  return { values }
}

// A vacancy must tell students how to apply.
export const hasApplicationRoute = (job) =>
  Boolean(job?.applicationUrl || job?.applicationEmail || job?.applicationContact)

export const NO_APPLICATION_ROUTE =
  'Add at least one way to apply: an application link, an application email, or contact details.'

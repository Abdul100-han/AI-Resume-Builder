// Year and CV-date rules shared by the API (server/) and the React app (src/).
// Plain ES module with no dependencies, so both sides import this one file.
//
// CV dates are stored as 'YYYY' or 'YYYY-MM'. Older records may hold full ISO dates
// ('2024-07-01', from the old date inputs) or text such as 'Jun 2024' (seed data);
// these are read as month + year and shown the same way.

export const CURRENT_YEAR = new Date().getFullYear()
// Oldest and newest years a student can pick: about 60 years back, a few years ahead
// (expected graduation, planned certifications).
export const MIN_YEAR = CURRENT_YEAR - 60
export const MAX_YEAR = CURRENT_YEAR + 6

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const inRange = (year, min = MIN_YEAR, max = MAX_YEAR) => year >= min && year <= max

// True only for a 4-digit year in range. Rejects letters, '0000', '9999', '20 26', etc.
export function isValidYear(value, min = MIN_YEAR, max = MAX_YEAR) {
  const text = String(value ?? '').trim()
  return /^\d{4}$/.test(text) && inRange(Number(text), min, max)
}

// Newest first, for year pickers.
export function yearRange(min = MIN_YEAR, max = MAX_YEAR) {
  const years = []
  for (let year = max; year >= min; year -= 1) years.push(String(year))
  return years
}

const monthFromName = (name) => {
  const index = MONTHS.findIndex((m) => String(name).toLowerCase().startsWith(m.toLowerCase()))
  return index === -1 ? null : index + 1
}

const pad = (month) => String(month).padStart(2, '0')

// Reads any stored CV date.
//   ''           -> { valid: true,  year: '',     month: '' }
//   '2026'       -> { valid: true,  year: '2026', month: '' }
//   '2024-07-01' -> { valid: true,  year: '2024', month: '07' }
//   'Jun 2024'   -> { valid: true,  year: '2024', month: '06' }
//   'abcd'       -> { valid: false, year: '',     month: '' }
export function parseCvDate(value) {
  const text = String(value ?? '').trim()
  const result = (year, month) => {
    if (!inRange(Number(year))) return { valid: false, year: '', month: '', raw: text }
    if (month !== undefined && month !== null && month !== '') {
      const m = Number(month)
      if (!Number.isInteger(m) || m < 1 || m > 12) return { valid: false, year: '', month: '', raw: text }
      return { valid: true, year: String(year), month: pad(m), raw: text }
    }
    return { valid: true, year: String(year), month: '', raw: text }
  }

  if (!text) return { valid: true, year: '', month: '', raw: '' }

  // 2024 | 2024-07 | 2024-07-01 (ISO, as saved by <input type="date">)
  let match = text.match(/^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/)
  if (match) return result(match[1], match[2])

  // Jun 2024 | June 2024 | Jun. 2024 | Jun, 2024
  match = text.match(/^([A-Za-z]{3,9})\.?,?\s+(\d{4})$/)
  if (match) {
    const month = monthFromName(match[1])
    return month ? result(match[2], month) : { valid: false, year: '', month: '', raw: text }
  }

  // 07/2024
  match = text.match(/^(\d{1,2})\/(\d{4})$/)
  if (match) return result(match[2], match[1])

  return { valid: false, year: '', month: '', raw: text }
}

// The stored form: '' | 'YYYY' | 'YYYY-MM'. Returns null when the value cannot be read.
export function normalizeCvDate(value) {
  const parsed = parseCvDate(value)
  if (!parsed.valid) return null
  if (!parsed.year) return ''
  return parsed.month ? `${parsed.year}-${parsed.month}` : parsed.year
}

// For CV previews: 'Jul 2024', '2026'. Text that cannot be read is shown as written
// rather than hidden, so nothing silently disappears from an older CV.
export function formatCvDate(value) {
  const parsed = parseCvDate(value)
  if (!parsed.valid) return String(value ?? '').trim()
  if (!parsed.year) return ''
  return parsed.month ? `${MONTHS[Number(parsed.month) - 1]} ${parsed.year}` : parsed.year
}

// True when both dates are readable and the end is clearly earlier than the start.
// If either side has no month, only the years are compared ('2024-06' → '2024' is fine).
export function isEndBeforeStart(start, end) {
  const a = parseCvDate(start)
  const b = parseCvDate(end)
  if (!a.valid || !b.valid || !a.year || !b.year) return false
  if (a.year !== b.year) return Number(b.year) < Number(a.year)
  if (!a.month || !b.month) return false
  return Number(b.month) < Number(a.month)
}

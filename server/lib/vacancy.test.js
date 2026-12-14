import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanApplication, closingDate, hasApplicationRoute, safeHttpUrl } from './vacancy.js'
import { cleanHobbies, cleanMemberships, cleanReferees } from '../controllers/resumeController.js'

test('only absolute http(s) links are accepted', () => {
  assert.equal(safeHttpUrl('https://company.com/careers'), 'https://company.com/careers')
  assert.equal(safeHttpUrl('http://jobs.example.org/apply?id=3'), 'http://jobs.example.org/apply?id=3')
  assert.equal(safeHttpUrl(''), '')
  for (const bad of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,x', 'mailto:a@b.co', 'ftp://x.com',
    'company.com/careers', '/careers', 'https://', 'https://nohost', 'https://user:pw@x.com', 'https://x.com/a b']) {
    assert.equal(safeHttpUrl(bad), null, `expected ${bad} to be rejected`)
  }
})

test('closing dates must be real calendar dates', () => {
  assert.equal(closingDate('2027-02-28'), '2027-02-28')
  assert.equal(closingDate(''), '')
  assert.equal(closingDate('2027-02-30'), null)
  assert.equal(closingDate('next week'), null)
})

test('cleanApplication validates and turns empty values into null', () => {
  const { values, error } = cleanApplication({
    applicationUrl: ' https://x.com/jobs ', applicationEmail: 'HR@X.COM', applicationContact: '', location: 'Kano', closingDate: '',
  })
  assert.equal(error, undefined)
  assert.deepEqual(values, { location: 'Kano', applicationUrl: 'https://x.com/jobs', applicationEmail: 'hr@x.com', applicationContact: null, closingDate: null })
  assert.match(cleanApplication({ applicationUrl: 'javascript:alert(1)' }).error, /http/)
  assert.match(cleanApplication({ applicationEmail: 'not-an-email' }).error, /not a valid/)
  assert.deepEqual(cleanApplication({}).values, {}, 'absent fields stay absent (partial updates)')
})

test('a vacancy needs at least one way to apply', () => {
  assert.equal(hasApplicationRoute({}), false)
  assert.equal(hasApplicationRoute({ applicationUrl: '', applicationEmail: null, applicationContact: '' }), false)
  assert.equal(hasApplicationRoute({ applicationContact: 'Call 0803…' }), true)
})

test('referees: empty rows dropped, contact checked, "on request" wins', () => {
  assert.deepEqual(cleanReferees([{ name: '', phone: '' }]), [])
  assert.deepEqual(cleanReferees([{ name: 'A' }, { availableOnRequest: true }]), [{ availableOnRequest: true }])
  const [ref] = cleanReferees([{ name: ' Dr. Musa ', email: 'MUSA@X.COM', position: 'HOD' }])
  assert.equal(ref.name, 'Dr. Musa')
  assert.equal(ref.email, 'musa@x.com')
  assert.throws(() => cleanReferees([{ name: 'A', email: 'nope' }]), /not a valid email/)
  assert.throws(() => cleanReferees([{ name: 'A', phone: 'call me' }]), /not a valid phone/)
  assert.throws(() => cleanReferees([{ name: 'A', position: 'HOD' }]), /phone number or an email/)
  assert.throws(() => cleanReferees([{ position: 'HOD', email: 'x@y.co' }]), /name/)
})

test('memberships: year must be valid, empty rows dropped', () => {
  assert.deepEqual(cleanMemberships([{ organization: '', membershipType: '' }]), [])
  assert.equal(cleanMemberships([{ organization: 'NSE', since: '2022' }])[0].since, '2022')
  assert.throws(() => cleanMemberships([{ organization: 'NSE', since: 'abcd' }]), /year between/)
  assert.throws(() => cleanMemberships([{ organization: 'NSE', since: '9999' }]), /year between/)
})

test('hobbies: strings or objects, blanks and repeats removed', () => {
  assert.deepEqual(cleanHobbies(['Chess', { name: ' chess ' }, '', { name: 'Football' }]), [{ name: 'Chess' }, { name: 'Football' }])
})

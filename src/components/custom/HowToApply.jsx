/* eslint-disable react/prop-types */
import { CalendarClock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react'

// Second line of defence: the API only stores http(s) links, but a link is only
// rendered if it still parses as one here.
function safeLink(value) {
  try {
    const url = new URL(String(value || ''))
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

const formatDate = (value) => {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

// "Closes 12 Jan 2027", or a warning once the date has passed.
function Closing({ value }) {
  if (!value) return null
  const today = new Date().toISOString().slice(0, 10)
  const closed = value < today
  return (
    <span className={`inline-flex items-center gap-1 ${closed ? 'text-red-700' : ''}`}>
      <CalendarClock className='h-3.5 w-3.5' />
      {closed ? `Closed ${formatDate(value)}` : `Closes ${formatDate(value)}`}
    </span>
  )
}

// Where and how to apply for a vacancy. applicantName (optional) goes in the email subject.
function HowToApply({ job, applicantName, className = '' }) {
  const link = safeLink(job?.applicationUrl)
  const email = String(job?.applicationEmail || '').trim()
  const contact = String(job?.applicationContact || '').trim()
  const hasMeta = job?.location || job?.closingDate
  if (!link && !email && !contact && !hasMeta) return null

  const subject = `Application for ${job.jobTitle}${applicantName ? ` – ${applicantName}` : ''}`
  const body = `Dear Hiring Team,\n\nI would like to apply for the ${job.jobTitle} position at ${job.company}. My CV is attached.\n\nKind regards,\n${applicantName || ''}`
  const mailto = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

  return (
    <div className={`rounded-md border border-primary/20 bg-primary/5 p-3 text-sm ${className}`}>
      {hasMeta && (
        <p className='flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600'>
          {job.location && <span className='inline-flex items-center gap-1'><MapPin className='h-3.5 w-3.5' />{job.location}</span>}
          <Closing value={job.closingDate} />
        </p>
      )}
      {(link || email || contact) && (
        <div className={hasMeta ? 'mt-2' : ''}>
          <p className='font-medium'>How to apply</p>
          <div className='mt-2 flex flex-wrap gap-2'>
            {link && (
              <a
                href={link}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/90'
              >
                Apply online <ExternalLink className='h-3.5 w-3.5' />
              </a>
            )}
            {email && (
              <a
                href={mailto}
                className='inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-white px-3 py-1.5 text-xs font-semibold text-primary hover:border-primary'
              >
                <Mail className='h-3.5 w-3.5' /> Email {email}
              </a>
            )}
          </div>
          {contact && (
            <p className='mt-2 flex items-start gap-1.5 text-xs text-gray-700'>
              <Phone className='mt-0.5 h-3.5 w-3.5 shrink-0' />
              <span className='whitespace-pre-line'>{contact}</span>
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export default HowToApply

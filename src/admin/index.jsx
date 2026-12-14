import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import BackendApi from '../../service/BackendApi'
import { LoaderCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import HowToApply from '@/components/custom/HowToApply'

const emptyForm = {
  jobTitle: '',
  company: '',
  description: '',
  requiredSkills: '',
  location: '',
  closingDate: '',
  applicationUrl: '',
  applicationEmail: '',
  applicationContact: '',
}

const APPLICATION_KEYS = ['applicationUrl', 'applicationEmail', 'applicationContact']

function AdminDashboard() {
  // RequireAuth role='admin' guards this route, so an admin is always signed in here.
  const { logout } = useAuth()
  const [jobs, setJobs] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const loadJobs = () => {
    BackendApi.getJobs()
      .then((resp) => setJobs(resp.data))
      .catch(() => setMessage('Could not load vacancies. Is the API server running?'))
  }

  useEffect(() => {
    loadJobs()
  }, [])

  const onSubmit = (event) => {
    event.preventDefault()
    setMessage('')
    // Same rule as the API: students must be told how to apply.
    if (!APPLICATION_KEYS.some((key) => form[key].trim())) {
      setMessage('Add at least one way to apply: an application link, an application email, or contact details.')
      return
    }
    setLoading(true)
    const payload = { ...form }
    const request = editingId
      ? BackendApi.updateJob(editingId, payload)
      : BackendApi.createJob(payload)

    request
      .then(() => {
        setForm(emptyForm)
        setEditingId(null)
        setMessage(editingId ? 'Vacancy updated' : 'Vacancy posted')
        loadJobs()
      })
      .catch((error) => {
        setMessage(error.response?.data?.message || 'Could not save vacancy')
      })
      .finally(() => setLoading(false))
  }

  const onEdit = (job) => {
    setEditingId(job.id)
    setForm({
      jobTitle: job.jobTitle,
      company: job.company,
      description: job.description,
      requiredSkills: (job.requiredSkills || []).join(', '),
      location: job.location || '',
      closingDate: job.closingDate || '',
      applicationUrl: job.applicationUrl || '',
      applicationEmail: job.applicationEmail || '',
      applicationContact: job.applicationContact || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const onDelete = (job) => {
    if (!window.confirm(`Delete ${job.jobTitle} at ${job.company}?`)) return
    BackendApi.deleteJob(job.id)
      .then(() => {
        if (editingId === job.id) {
          setEditingId(null)
          setForm(emptyForm)
        }
        loadJobs()
      })
      .catch((error) => setMessage(error.response?.data?.message || 'Could not delete vacancy'))
  }

  return (
    <div className="p-10 md:px-20 lg:px-32">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-3xl">Job vacancies</h2>
          <p className="text-gray-500">Create openings students can match against their CV.</p>
        </div>
        <Button variant="outline" onClick={logout}>Sign out</Button>
      </div>

      <form onSubmit={onSubmit} className="mt-8 grid gap-3 border rounded-lg p-5">
        <h3 className="font-semibold text-lg">{editingId ? 'Edit vacancy' : 'Post a vacancy'}</h3>
        <Input placeholder="Job title" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} required />
        <Input placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required />
        <Textarea placeholder="Job description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <Input placeholder="Required skills, separated by commas" value={form.requiredSkills} onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm" htmlFor="job-location">Location</label>
            <Input id="job-location" placeholder="e.g. Nassarawa GRA, Kano" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div>
            <label className="text-sm" htmlFor="job-closing">Closing date</label>
            <Input id="job-closing" type="date" value={form.closingDate} onChange={(e) => setForm({ ...form, closingDate: e.target.value })} />
          </div>
        </div>
        <fieldset className="grid gap-3 rounded-md border p-3">
          <legend className="px-1 text-sm font-medium">How to apply <span className="font-normal text-gray-500">(at least one)</span></legend>
          <div>
            <label className="text-sm" htmlFor="job-url">Application link</label>
            <Input id="job-url" type="url" placeholder="https://company.com/careers/role" value={form.applicationUrl} onChange={(e) => setForm({ ...form, applicationUrl: e.target.value })} />
          </div>
          <div>
            <label className="text-sm" htmlFor="job-email">Application email</label>
            <Input id="job-email" type="email" placeholder="careers@company.com" value={form.applicationEmail} onChange={(e) => setForm({ ...form, applicationEmail: e.target.value })} />
          </div>
          <div>
            <label className="text-sm" htmlFor="job-contact">Contact details</label>
            <Textarea id="job-contact" rows={2} placeholder="Contact person, phone number, or office address" value={form.applicationContact} onChange={(e) => setForm({ ...form, applicationContact: e.target.value })} />
          </div>
        </fieldset>
        {message && <p className="text-sm text-gray-600" role="status">{message}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" /> : editingId ? 'Update vacancy' : 'Post vacancy'}
          </Button>
          {editingId && (
            <Button type="button" variant="outline" onClick={() => { setEditingId(null); setForm(emptyForm) }}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <div className="mt-8 grid gap-4">
        {jobs.map((job) => (
          <div key={job.id} className="border rounded-lg p-5">
            <div className="flex justify-between gap-4">
              <div>
                <h3 className="font-semibold text-lg">{job.jobTitle}</h3>
                <p className="text-sm text-gray-500">{job.company} · {new Date(job.postedDate).toLocaleDateString()}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => onEdit(job)}>Edit</Button>
                <Button variant="outline" size="sm" onClick={() => onDelete(job)}>Delete</Button>
              </div>
            </div>
            <p className="mt-3 text-sm">{job.description}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(job.requiredSkills || []).map((skill) => (
                <span key={skill} className="text-xs bg-slate-100 rounded-full px-3 py-1">{skill}</span>
              ))}
            </div>
            <HowToApply job={job} className="mt-3" />
            {!APPLICATION_KEYS.some((key) => job[key]) && (
              <p className="mt-3 text-xs text-amber-700">No application details yet. Edit this vacancy to add a link, email or contact so students can apply.</p>
            )}
          </div>
        ))}
        {jobs.length === 0 && <p className="text-gray-500">No vacancies posted yet.</p>}
      </div>
    </div>
  )
}

export default AdminDashboard

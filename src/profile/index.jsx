import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import BackendApi from '../../service/BackendApi'
import { useAuth } from '@/context/AuthContext'
import { DEPARTMENTS, INSTITUTION, fieldClass } from '@/lib/studentOptions'
import { toast } from 'sonner'
import DemoAccounts from './DemoAccounts'
import YearSelect from '@/components/custom/YearSelect'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const emptyProfile = {
  fullName: '',
  contactEmail: '',
  institution: INSTITUTION,
  department: '',
  academicStatus: '',
  graduationYear: '',
  targetRoles: '',
  skillsSummary: '',
}

// Server profile -> form state ("Other" + free text for departments not in the list).
function toForm(studentProfile, fallbackName) {
  const profile = { ...emptyProfile, ...(studentProfile || {}) }
  const known = DEPARTMENTS.includes(profile.department)
  return {
    customDepartment: known || !profile.department ? '' : profile.department,
    form: {
      ...profile,
      department: known || !profile.department ? profile.department : 'Other',
      fullName: profile.fullName || fallbackName || '',
    },
  }
}

const isComplete = (profile) => Boolean(profile?.department && profile?.academicStatus && profile?.graduationYear)

function StudentProfile() {
  const { user, refresh } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const [customDepartment, setCustomDepartment] = useState('')
  const [loading, setLoading] = useState(false)
  // Whether a complete profile existed before this save ("created" vs "updated").
  const [hadProfile, setHadProfile] = useState(false)
  const [saved, setSaved] = useState(null)

  const applyProfile = (studentProfile) => {
    const next = toForm(studentProfile, user?.name)
    setCustomDepartment(next.customDepartment)
    setForm(next.form)
    setHadProfile(isComplete(studentProfile))
  }

  // Loads when the page opens and again when the signed-in account changes (demo switch).
  // Keyed on the id only: refreshing the header name after a save must not reload the form.
  useEffect(() => {
    if (!user?.id) return
    setForm(null)
    BackendApi.getProfile()
      .then((resp) => applyProfile(resp.data.studentProfile))
      .catch(() => {
        setForm({ ...emptyProfile, fullName: user.name || '' })
        toast.error('Could not load the profile. Check that the API server is running and Supabase is configured, then refresh.')
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }))

  const onSave = (event) => {
    event.preventDefault()
    const department = form.department === 'Other' ? customDepartment.trim() : form.department
    setLoading(true)
    BackendApi.saveProfile({
      ...form,
      department,
    })
      .then((resp) => {
        // Show exactly what the server stored; no page reload.
        const created = !hadProfile
        applyProfile(resp.data.studentProfile)
        toast.success(created ? 'Student profile created' : 'Student profile saved')
        setSaved({ created, name: resp.data.studentProfile?.fullName || resp.data.name })
        // Header shows the (possibly new) name.
        refresh().catch(() => {})
      })
      .catch((error) => {
        toast.error(error.response?.data?.message || 'Could not save the profile')
      })
      .finally(() => setLoading(false))
  }

  const goTo = (path) => {
    setSaved(null)
    navigate(path)
  }

  return (
    <div className="p-10 md:px-20 lg:px-32">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Kano State Polytechnic</p>
      <h2 className="mt-2 font-bold text-3xl">Student profile</h2>
      <p className="mt-2 max-w-2xl text-gray-500">
        Final-year students and recent graduates can save their academic details here. New resumes start from this profile.
      </p>

      {!form ? (
        <p className="mt-8 text-gray-500">Loading profile...</p>
      ) : (
        <form onSubmit={onSave} className="mt-8 max-w-2xl space-y-4 rounded-lg border border-t-4 border-t-primary p-5 shadow-lg">
          <div>
            <label className="text-sm" htmlFor="fullName">Full name</label>
            <Input id="fullName" value={form.fullName} onChange={(e) => setField('fullName', e.target.value)} required />
          </div>
          <div>
            <label className="text-sm" htmlFor="contactEmail">Contact email</label>
            <Input id="contactEmail" type="email" value={form.contactEmail} onChange={(e) => setField('contactEmail', e.target.value)} required />
            <p className="mt-1 text-xs text-gray-500">Shown on your CV. You sign in with {user?.email}.</p>
          </div>
          <div>
            <label className="text-sm" htmlFor="institution">Institution</label>
            <Input id="institution" value={form.institution} onChange={(e) => setField('institution', e.target.value)} required />
          </div>
          <div>
            <label className="text-sm" htmlFor="department">Department / program</label>
            <select id="department" className={fieldClass} value={form.department} onChange={(e) => setField('department', e.target.value)} required>
              <option value="">Select a program</option>
              {DEPARTMENTS.map((department) => (
                <option key={department} value={department}>{department}</option>
              ))}
              <option value="Other">Other</option>
            </select>
            {form.department === 'Other' && (
              <Input className="mt-2" placeholder="Enter your department" value={customDepartment} onChange={(e) => setCustomDepartment(e.target.value)} required />
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm" htmlFor="academicStatus">Academic status</label>
              <select id="academicStatus" className={fieldClass} value={form.academicStatus} onChange={(e) => setField('academicStatus', e.target.value)} required>
                <option value="">Select status</option>
                <option value="Final-Year Student">Final-Year Student</option>
                <option value="Recent Graduate">Recent Graduate</option>
              </select>
            </div>
            <div>
              <label className="text-sm" htmlFor="graduationYear">Graduation year</label>
              <YearSelect id="graduationYear" value={form.graduationYear} onChange={(year) => setField('graduationYear', year)} required />
            </div>
          </div>
          <div>
            <label className="text-sm" htmlFor="targetRoles">Target roles / career interests</label>
            <Input id="targetRoles" placeholder="Software developer, data analyst" value={form.targetRoles} onChange={(e) => setField('targetRoles', e.target.value)} />
          </div>
          <div>
            <label className="text-sm" htmlFor="skillsSummary">Core skills</label>
            <Textarea id="skillsSummary" placeholder="JavaScript, React, communication" value={form.skillsSummary} onChange={(e) => setField('skillsSummary', e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={loading}>
              {loading ? <LoaderCircle className="animate-spin" /> : 'Save profile'}
            </Button>
            <Link to="/dashboard">
              <Button type="button" variant="outline">Back to resumes</Button>
            </Link>
          </div>
        </form>
      )}

      <DemoAccounts />

      <Dialog open={Boolean(saved)} onOpenChange={(open) => { if (!open) setSaved(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              {saved?.created ? 'Profile created' : 'Profile saved'}
            </DialogTitle>
            <DialogDescription>
              {saved?.created
                ? `Your student profile is ready${saved?.name ? `, ${saved.name}` : ''}. New resumes will start from these details, and job matches will use your department and target roles.`
                : 'Your changes are saved. New resumes and job matches will use the updated details.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setSaved(null)}>Keep editing</Button>
            <Button variant="outline" onClick={() => goTo('/jobs')}>View job matches</Button>
            <Button onClick={() => goTo('/dashboard')}>Go to dashboard</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default StudentProfile

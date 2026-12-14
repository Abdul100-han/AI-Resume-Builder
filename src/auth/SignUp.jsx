import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { signInTarget, useAfterSignIn, useAuth } from '@/context/AuthContext'
import { ACADEMIC_STATUSES, DEPARTMENTS, fieldClass } from '@/lib/studentOptions'

const MIN_PASSWORD = 8

function SignUp() {
  const { user, loading: checking, register } = useAuth()
  const afterSignIn = useAfterSignIn()
  const location = useLocation()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    department: '',
    academicStatus: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!checking && user) return <Navigate to={signInTarget(location, user)} replace />

  const setField = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }))

  const onSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (form.password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`)
      return
    }
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const signedIn = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        studentProfile: { department: form.department, academicStatus: form.academicStatus },
      })
      afterSignIn(signedIn)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create the account. Check that the API server is running.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='mx-auto max-w-md p-10'>
      <p className='text-sm font-semibold uppercase tracking-[0.16em] text-primary'>Kano State Polytechnic</p>
      <h2 className='mt-2 text-3xl font-bold'>Create a student account</h2>
      <p className='mt-2 text-gray-500'>
        For final-year students and recent graduates. Your CVs, profile and job matches are saved to this account.
      </p>

      <form className='mt-8 space-y-4' onSubmit={onSubmit}>
        <div>
          <label className='text-sm' htmlFor='name'>Full name</label>
          <Input id='name' autoComplete='name' value={form.name} onChange={setField('name')} required />
        </div>
        <div>
          <label className='text-sm' htmlFor='email'>Email</label>
          <Input id='email' type='email' autoComplete='email' value={form.email} onChange={setField('email')} required />
        </div>
        <div className='grid gap-4 sm:grid-cols-2'>
          <div>
            <label className='text-sm' htmlFor='password'>Password</label>
            <Input id='password' type='password' autoComplete='new-password' minLength={MIN_PASSWORD} value={form.password} onChange={setField('password')} required />
          </div>
          <div>
            <label className='text-sm' htmlFor='confirm'>Confirm password</label>
            <Input id='confirm' type='password' autoComplete='new-password' value={form.confirm} onChange={setField('confirm')} required />
          </div>
        </div>
        <p className='text-xs text-gray-500'>At least {MIN_PASSWORD} characters.</p>
        <div className='grid gap-4 sm:grid-cols-2'>
          <div>
            <label className='text-sm' htmlFor='department'>Department <span className='text-gray-400'>(optional)</span></label>
            <select id='department' className={fieldClass} value={form.department} onChange={setField('department')}>
              <option value=''>Choose later</option>
              {DEPARTMENTS.map((department) => <option key={department} value={department}>{department}</option>)}
            </select>
          </div>
          <div>
            <label className='text-sm' htmlFor='academicStatus'>Status <span className='text-gray-400'>(optional)</span></label>
            <select id='academicStatus' className={fieldClass} value={form.academicStatus} onChange={setField('academicStatus')}>
              <option value=''>Choose later</option>
              {ACADEMIC_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
        </div>
        {error && <p className='text-sm text-red-600' role='alert'>{error}</p>}
        <Button type='submit' className='w-full' disabled={loading}>
          {loading ? <LoaderCircle className='animate-spin' /> : 'Create account'}
        </Button>
      </form>

      <p className='mt-6 text-sm text-gray-600'>
        Already have an account?{' '}
        <Link to='/login' state={location.state} className='font-medium text-primary underline-offset-4 hover:underline'>
          Sign in
        </Link>
      </p>
    </div>
  )
}

export default SignUp

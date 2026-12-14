/* eslint-disable react/prop-types */
import { useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'

// Must match STUDENTS and DEMO_STUDENT_PASSWORD in server/seed.js.
const DEMO_PASSWORD = 'Student123!'
const DEMO_STUDENTS = [
  { email: 'aisha.bello@demo.local', name: 'Aisha Musa Bello', note: 'HND Computer Science · Final-Year Student' },
  { email: 'ibrahim.yakubu@demo.local', name: 'Ibrahim Sani Yakubu', note: 'HND Electrical Engineering · Recent Graduate' },
]

const showDemoAccounts = import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true'

// Signs in as a seeded student in one click (demos and project defence).
// onSignedIn(user) runs after a successful sign-in.
function DemoAccounts({ onSignedIn }) {
  const { user, login } = useAuth()
  const [pending, setPending] = useState('')

  if (!showDemoAccounts) return null

  const choose = async (student) => {
    if (student.email === user?.email) return
    setPending(student.email)
    try {
      const signedIn = await login(student.email, DEMO_PASSWORD)
      toast(`Signed in as ${signedIn.name}`)
      onSignedIn?.(signedIn)
    } catch (error) {
      toast(error.response?.data?.message === 'Invalid email or password'
        ? 'Demo sign-in failed. Run "npm run seed" to create the demo students and their passwords.'
        : error.response?.data?.message || 'Demo sign-in failed. Is the API server running?')
    } finally {
      setPending('')
    }
  }

  return (
    <div className='mt-10 max-w-2xl rounded-lg border border-dashed p-5'>
      <h3 className='font-semibold'>Demo accounts</h3>
      <p className='mt-1 text-sm text-gray-500'>
        Sign in as a seeded Kano State Polytechnic student (run <code>npm run seed</code> first; password <code>{DEMO_PASSWORD}</code>).
        Shown in development or when <code>VITE_DEMO_MODE=true</code>.
      </p>
      <div className='mt-4 grid gap-3 sm:grid-cols-2'>
        {DEMO_STUDENTS.map((student) => (
          <button
            key={student.email}
            type='button'
            disabled={Boolean(pending)}
            onClick={() => choose(student)}
            className={`rounded-md border p-3 text-left text-sm hover:bg-slate-50 disabled:opacity-60 ${
              user?.email === student.email ? 'border-primary ring-1 ring-primary' : ''
            }`}
          >
            <span className='flex items-center gap-2 font-medium'>
              {student.name}
              {pending === student.email && <LoaderCircle className='h-3.5 w-3.5 animate-spin' />}
            </span>
            <span className='block text-xs text-gray-500'>{student.note}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default DemoAccounts

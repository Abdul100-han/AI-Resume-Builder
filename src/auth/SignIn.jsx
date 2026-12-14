import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { signInTarget, useAfterSignIn, useAuth } from '@/context/AuthContext'
import DemoAccounts from '@/profile/DemoAccounts'

function SignIn() {
  const { user, loading: checking, login } = useAuth()
  const afterSignIn = useAfterSignIn()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!checking && user) return <Navigate to={signInTarget(location, user)} replace />

  const onSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      afterSignIn(await login(email, password))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not sign in. Check that the API server is running.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='mx-auto max-w-md p-10'>
      <h2 className='text-3xl font-bold'>Sign in</h2>
      <p className='mt-2 text-gray-500'>Students and administrators sign in with their email and password.</p>

      <form className='mt-8 space-y-4' onSubmit={onSubmit}>
        <div>
          <label className='text-sm' htmlFor='email'>Email</label>
          <Input id='email' type='email' autoComplete='email' value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className='text-sm' htmlFor='password'>Password</label>
          <Input id='password' type='password' autoComplete='current-password' value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p className='text-sm text-red-600' role='alert'>{error}</p>}
        <Button type='submit' className='w-full' disabled={loading}>
          {loading ? <LoaderCircle className='animate-spin' /> : 'Sign in'}
        </Button>
      </form>

      <p className='mt-6 text-sm text-gray-600'>
        New student?{' '}
        <Link to='/register' state={location.state} className='font-medium text-primary underline-offset-4 hover:underline'>
          Create an account
        </Link>
      </p>

      <DemoAccounts onSignedIn={afterSignIn} />
    </div>
  )
}

export default SignIn

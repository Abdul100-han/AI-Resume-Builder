/* eslint-disable react/prop-types */
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { homeFor, useAuth } from '@/context/AuthContext'

// Route guard. Signed-out visitors go to /login and come back afterwards;
// a signed-in user with the wrong role goes to their own home page.
function RequireAuth({ role }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className='flex justify-center p-20 text-gray-500'>
        <LoaderCircle className='animate-spin' />
      </div>
    )
  }
  if (!user) return <Navigate to='/login' replace state={{ from: location }} />
  if (role && user.role !== role) return <Navigate to={homeFor(user)} replace />
  return <Outlet />
}

export default RequireAuth

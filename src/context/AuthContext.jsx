/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import BackendApi, { AUTH_EXPIRED_EVENT, getToken, setToken } from '../../service/BackendApi'

const AuthContext = createContext(null)

// Where each role lands after signing in.
export const homeFor = (user) => (user?.role === 'admin' ? '/admin' : '/dashboard')

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // True until the stored token (if any) has been checked against /api/auth/me.
  const [loading, setLoading] = useState(() => Boolean(getToken()))
  const navigate = useNavigate()
  const location = useLocation()

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null)
      return null
    }
    try {
      const { data } = await BackendApi.me()
      setUser(data)
      return data
    } catch (error) {
      // 401 already cleared the token in BackendApi. Other errors (server down) keep it,
      // so a brief outage does not sign the user out.
      if (error.response?.status === 401) setUser(null)
      throw error
    }
  }, [])

  useEffect(() => {
    if (!getToken()) return
    refresh().catch(() => {}).finally(() => setLoading(false))
  }, [refresh])

  // Session expired mid-use: sign out and come back here after signing in again.
  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      toast('Your session has ended. Please sign in again.')
      navigate('/login', { replace: true, state: { from: location } })
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [navigate, location])

  const startSession = useCallback(async ({ token }) => {
    setToken(token)
    return refresh()
  }, [refresh])

  const login = useCallback(async (email, password) => {
    const { data } = await BackendApi.login(email, password)
    return startSession(data)
  }, [startSession])

  const register = useCallback(async (details) => {
    const { data } = await BackendApi.register(details)
    return startSession(data)
  }, [startSession])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    navigate('/login', { replace: true })
  }, [navigate])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

// After signing in, return to the page that asked for it (kept in location.state.from
// by RequireAuth), otherwise the user's home page.
export function signInTarget(location, user) {
  const from = location.state?.from
  return from?.pathname && !['/login', '/register'].includes(from.pathname)
    ? `${from.pathname}${from.search || ''}`
    : homeFor(user)
}

export function useAfterSignIn() {
  const navigate = useNavigate()
  const location = useLocation()
  return (user) => navigate(signInTarget(location, user), { replace: true })
}

// Root route element: every page, including Home and the public CV view, can read the session.
export function AuthLayout() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}

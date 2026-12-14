import axios from 'axios'

// One sign-in token for students and admins (replaces the old `adminToken` and the
// passwordless `resume-builder-user` guest email).
const TOKEN_KEY = 'authToken'
const LEGACY_KEYS = ['adminToken', 'resume-builder-user']
LEGACY_KEYS.forEach((key) => localStorage.removeItem(key))

export const AUTH_EXPIRED_EVENT = 'auth:expired'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// A 401 on a request that carried a token means the session expired or the account
// is gone: drop the token and let AuthContext sign out and send the user to /login.
// Wrong credentials on /login (no token sent) are left to the form to report.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = Boolean(error.config?.headers?.Authorization)
    if (error.response?.status === 401 && sentToken) {
      setToken(null)
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
    return Promise.reject(error)
  }
)

const BackendApi = {
  register: (data) => api.post('/api/auth/register', data),
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  me: () => api.get('/api/auth/me'),
  getJobs: () => api.get('/api/jobs'),
  createJob: (data) => api.post('/api/jobs', data),
  updateJob: (id, data) => api.put(`/api/jobs/${id}`, data),
  deleteJob: (id) => api.delete(`/api/jobs/${id}`),
  createResume: (data) => api.post('/api/resumes', data),
  getResumes: () => api.get('/api/resumes'),
  getResumeById: (id) => api.get(`/api/resumes/${id}`),
  updateResume: (id, data) => api.put(`/api/resumes/${id}`, data),
  deleteResume: (id) => api.delete(`/api/resumes/${id}`),
  syncResume: (data) => api.put('/api/resumes/sync', data),
  getJobMatches: () => api.get('/api/match'),
  getProfile: () => api.get('/api/profile'),
  saveProfile: (data) => api.put('/api/profile', data),
}

export default BackendApi

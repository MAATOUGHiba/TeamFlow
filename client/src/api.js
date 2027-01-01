import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const savedSession = localStorage.getItem('teamflow-session')
  if (savedSession) {
    try {
      const session = JSON.parse(savedSession)
      if (session.token) config.headers.Authorization = `Bearer ${session.token}`
    } catch {
      localStorage.removeItem('teamflow-session')
    }
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || ''
    if (error.response?.status === 401 && !requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
      localStorage.removeItem('teamflow-session')
      window.dispatchEvent(new Event('teamflow:unauthorized'))
    }
    return Promise.reject(error)
  }
)

export default api

import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:5000/api/',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

let csrfToken: string | null = null

export async function fetchCsrfToken(): Promise<void> {
  try {
    const { data } = await api.get('/csrf-token')
    csrfToken = data.csrfToken || null
  } catch (error) {
    console.error('Failed to fetch CSRF token:', error)
  }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  if (csrfToken && ['post', 'put', 'delete', 'patch'].includes((config.method || '').toLowerCase())) {
    config.headers['X-CSRF-Token'] = csrfToken
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (!original || !error.response) return Promise.reject(error)
    if (error.response.status === 401 && !original._retry) {
      original._retry = true
      const refreshToken = localStorage.getItem('refresh_token')
      if (!refreshToken) return Promise.reject(error)
      try {
        const { data } = await axios.post('http://localhost:5000/api/auth/refresh', { refreshToken })
        const newAccess = data.data.tokens.accessToken
        localStorage.setItem('access_token', newAccess)
        original.headers.Authorization = `Bearer ${newAccess}`
        return axios(original)
      } catch (_e) {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        return Promise.reject(error)
      }
    }
    return Promise.reject(error)
  }
)

export default api
import { createContext, useContext, useState, useEffect } from 'react'
import api, { fetchCsrfToken } from '../services/api'

const AuthContext = createContext(null)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const init = async () => {
      await fetchCsrfToken()
      const token = localStorage.getItem('access_token')
      if (token) {
        try {
          const response = await api.get('/users/me')
          setUser(response.data.data)
        } catch (error) {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
        }
      }
      setLoading(false)
    }
    init()
  }, [])

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password })
    const payload = response.data.data
    localStorage.setItem('access_token', payload.tokens.accessToken)
    localStorage.setItem('refresh_token', payload.tokens.refreshToken)
    setUser(payload.user)
    return payload.user
  }

  const register = async (userData) => {
    const response = await api.post('/auth/register', userData)
    const payload = response.data.data
    localStorage.setItem('access_token', payload.tokens.accessToken)
    if (payload.tokens.refreshToken) {
      localStorage.setItem('refresh_token', payload.tokens.refreshToken)
    }
    setUser(payload.user)
    return payload.user
  }

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('refresh_token')
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken })
      }
    } catch (_e) {
      // ignore logout errors
    }
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    setUser(null)
  }

  const updateUser = (userData) => {
    setUser((prev) => ({ ...prev, ...userData }))
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

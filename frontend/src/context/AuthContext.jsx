import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, setToken, setUnauthorizedHandler } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // "ready" = we know whether the saved token is valid (instant when there is no token)
  const [ready, setReady] = useState(!getToken())

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null)
      setUser(null)
    })

    if (!getToken()) return undefined
    let cancelled = false

    async function restore() {
      // a sleeping free-tier server can need a few tries to wake up
      for (let attempt = 0; attempt < 5 && !cancelled; attempt += 1) {
        try {
          const me = await api.get('/auth/me')
          if (!cancelled) setUser(me)
          break
        } catch (err) {
          if (err.status === 401) break // token expired: handler already cleared it
          await new Promise((resolve) => setTimeout(resolve, 4000))
        }
      }
      if (!cancelled) setReady(true)
    }
    restore()
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const result = await api.post('/auth/login', { email, password })
    setToken(result.token)
    setUser(result.user)
    return result.user
  }, [])

  const register = useCallback(async (details) => {
    const result = await api.post('/auth/register', details)
    setToken(result.token)
    setUser(result.user)
    return result.user
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (details) => {
    const updated = await api.put('/auth/me', details)
    setUser(updated)
    return updated
  }, [])

  const value = useMemo(
    () => ({ user, ready, login, register, logout, updateProfile }),
    [user, ready, login, register, logout, updateProfile],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

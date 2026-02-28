import { createContext, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const stored = localStorage.getItem('token')
    if (!stored || stored === 'null' || stored === 'undefined') {
      localStorage.removeItem('token')
      return null
    }
    return stored
  })

  const value = useMemo(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      login: (newToken) => {
        if (typeof newToken !== 'string' || !newToken.trim()) {
          throw new Error('Authentication token missing from server response')
        }
        localStorage.setItem('token', newToken)
        setToken(newToken)
      },
      logout: () => {
        localStorage.removeItem('token')
        setToken(null)
      },
    }),
    [token]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export type User = { name: string; email: string; phone?: string }
type AuthValue = { user: User | null; login: (email: string, password: string) => boolean; register: (name: string, email: string, password: string) => boolean; logout: () => void; updateProfile: (user: User) => void }

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try { return JSON.parse(localStorage.getItem('groovy-user') || localStorage.getItem('zepto-user') || 'null') as User | null } catch { return null }
  })
  const save = (next: User | null) => {
    setUser(next)
    if (next) localStorage.setItem('groovy-user', JSON.stringify(next))
    else {
      localStorage.removeItem('groovy-user')
      localStorage.removeItem('zepto-user')
    }
  }
  const value = useMemo<AuthValue>(() => ({
    user,
    login: (email, password) => {
      if (!email.trim() || password.length < 4) return false
      const saved = localStorage.getItem(`groovy-account-${email.toLowerCase()}`) || localStorage.getItem(`zepto-account-${email.toLowerCase()}`)
      const account = saved ? JSON.parse(saved) as User : { name: email.split('@')[0] || 'There', email }
      save(account)
      return true
    },
    register: (name, email, password) => {
      if (!name.trim() || !email.trim() || password.length < 4) return false
      const account = { name: name.trim(), email: email.trim() }
      localStorage.setItem(`groovy-account-${email.toLowerCase()}`, JSON.stringify(account))
      save(account)
      return true
    },
    logout: () => save(null),
    updateProfile: save,
  }), [user])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}

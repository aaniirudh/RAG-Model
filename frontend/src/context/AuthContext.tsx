import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { supabase, SUPABASE_CONFIGURED } from '../lib/supabase'
import type { Session } from '@supabase/supabase-js'

interface User {
  id: string
  username: string
  email: string
  avatar_url: string
}

interface AuthContextValue {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (username: string, email: string, password: string) => Promise<void>
  logout: () => void
  authHeader: () => Record<string, string>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function sessionToUser(session: Session): User {
  const meta = session.user.user_metadata || {}
  return {
    id:         session.user.id,
    username:   (meta.username || meta.full_name || session.user.email?.split('@')[0] || 'user') as string,
    email:      session.user.email || '',
    avatar_url: (meta.avatar_url || '') as string,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,  setUser]  = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    // Skip entirely when Supabase is not configured
    if (!SUPABASE_CONFIGURED) return

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setUser(sessionToUser(data.session))
        setToken(data.session.access_token)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUser(sessionToUser(session))
        setToken(session.access_token)
      } else {
        setUser(null)
        setToken(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    if (!SUPABASE_CONFIGURED) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
  }, [])

  const register = useCallback(async (username: string, email: string, password: string) => {
    if (!SUPABASE_CONFIGURED) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env')
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    })
    if (error) throw new Error(error.message)
  }, [])

  const logout = useCallback(async () => {
    if (!SUPABASE_CONFIGURED) return
    await supabase.auth.signOut()
  }, [])

  const authHeader = useCallback((): Record<string, string> => {
    return token ? { Authorization: `Bearer ${token}` } : {}
  }, [token])

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, authHeader }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')
  return ctx
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { UNAUTHORIZED_EVENT } from '../lib/api'
import { AUTH_USERNAME, credentialsForLogin, isNeonConfigured, neon } from '../lib/neon'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'unconfigured'

export interface AuthUser {
  id: string
  name: string
  email: string
}

interface AuthContextValue {
  status: AuthStatus
  user: AuthUser | null
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface SessionLike {
  user?: { id?: string; name?: string | null; email?: string | null } | null
}

async function readSession(): Promise<AuthUser | null> {
  try {
    const result = (await neon.auth.getSession()) as unknown as {
      data?: (SessionLike & { session?: unknown }) | null
      user?: SessionLike['user']
    }
    const data = result?.data ?? (result as SessionLike | null)
    const user = data?.user
    if (!user?.id) return null
    return {
      id: user.id,
      name: user.name || AUTH_USERNAME,
      email: user.email || '',
    }
  } catch {
    return null
  }
}

function loginErrorMessage(error: unknown): string {
  const raw =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message ?? '')
      : ''
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''
  const text = `${code} ${raw}`.toLowerCase()

  if (text.includes('invalid') || text.includes('credential') || text.includes('password')) {
    return 'Usuario o contraseña incorrectos.'
  }
  if (text.includes('fetch') || text.includes('network') || text.includes('failed to fetch')) {
    return 'No se pudo conectar con Neon. Revisa tu conexión e inténtalo de nuevo.'
  }
  return 'No se pudo iniciar sesión. Inténtalo de nuevo.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(isNeonConfigured ? 'loading' : 'unconfigured')
  const [user, setUser] = useState<AuthUser | null>(null)
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!isNeonConfigured) return
    let cancelled = false
    readSession().then((sessionUser) => {
      if (cancelled) return
      if (sessionUser) {
        setUser(sessionUser)
        setStatus('authenticated')
      } else {
        setUser(null)
        setStatus('anonymous')
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!isNeonConfigured) return
    const onUnauthorized = () => {
      setUser(null)
      setStatus('anonymous')
      queryClient.clear()
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized)
  }, [queryClient])

  const signIn = useCallback(
    async (username: string, password: string) => {
      const credentials = credentialsForLogin(username, password)
      if (!credentials) {
        throw new Error('Usuario o contraseña incorrectos.')
      }

      let result: { error?: unknown } | undefined
      try {
        result = (await neon.auth.signIn.email({
          email: credentials.email,
          password: credentials.password,
        })) as { error?: unknown } | undefined
      } catch (error) {
        throw new Error(loginErrorMessage(error))
      }

      if (result?.error) {
        throw new Error(loginErrorMessage(result.error))
      }

      const sessionUser = await readSession()
      if (!sessionUser) {
        throw new Error('No se pudo confirmar la sesión. Inténtalo de nuevo.')
      }

      queryClient.clear()
      setUser(sessionUser)
      setStatus('authenticated')
    },
    [queryClient],
  )

  const signOut = useCallback(async () => {
    try {
      await neon.auth.signOut()
    } catch {
      // Aunque falle la llamada remota, cerramos la sesión local.
    } finally {
      setUser(null)
      setStatus('anonymous')
      queryClient.clear()
    }
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, signIn, signOut }),
    [status, user, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return context
}

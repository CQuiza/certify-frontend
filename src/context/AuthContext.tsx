import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { authService } from '../services/authService'
import { enrollmentService } from '../services/enrollmentService'
import { broadcastLogout, onAuthMessage } from '../lib/authChannel'
import { setSentryUser } from '../lib/sentry'
import type { User } from '../types'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  /** false mientras se resuelve la sesión contra el backend (cookie HttpOnly). */
  ready: boolean
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string, turnstileToken?: string) => Promise<void>
  register: (data: {
    email: string
    password: string
    name: string
    first_last_name?: string
    second_last_name?: string | null
    identity_type?: string
    identity_number: string
    phone_number: string
    birth_date: string
    accepted_terms: boolean
    turnstile_token?: string
  }) => Promise<void>
  acceptEula: () => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// localStorage puede estar bloqueado (iframe con sandbox, cookies de sitio
// deshabilitadas). Nunca debe romper el arranque de la app: la sesión real vive
// en las cookies HttpOnly y se resuelve con GET /auth/me.
function getMinimalUser(): User | null {
  try {
    const uid = localStorage.getItem('_uid')
    const role = localStorage.getItem('_role')
    if (!uid || !role) return null
    return { id: Number(uid), role } as User
  } catch {
    return null
  }
}

function storeMinimalUser(u: User): void {
  try {
    localStorage.setItem('_uid', String(u.id))
    localStorage.setItem('_role', u.role)
  } catch {
    // sin almacenamiento: la cookie sigue siendo la fuente de verdad
  }
}

function clearStoredUser(): void {
  try {
    localStorage.removeItem('_uid')
    localStorage.removeItem('_role')
  } catch {
    // sin almacenamiento no hay nada que limpiar
  }
}

/**
 * ¿Hay rastro de una sesión previa? Evita consultar /auth/me (y consumir el
 * rate limit de refresh) en cada visita anónima.
 *
 * - `_uid`: sesión en este mismo origen (aunque el access token haya expirado;
 *   el refresh cookie de 30 días la recupera).
 * - `csrf_token`: se emite junto al access token y se comparte entre
 *   subdominios, así que delata una sesión reciente al llegar a {tenant}.{root}.
 */
function hasSessionHint(): boolean {
  if (getMinimalUser()) return true
  try {
    return document.cookie
      .split(';')
      .some((cookie) => cookie.trim().startsWith('csrf_token='))
  } catch {
    return false
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getMinimalUser)
  const [ready, setReady] = useState(false)
  // Evita que el bootstrap pise una sesión recién creada por login/register.
  const sessionResolved = useRef(false)
  const navigate = useNavigate()

  // La sesión se resuelve SIEMPRE contra el backend, no contra localStorage:
  // la cookie HttpOnly se comparte entre subdominios y es la fuente de verdad.
  // Sin esto, al entrar a {tenant}.{root} (impersonación o login en el
  // subdominio) el SPA no ve `_uid` en su propio localStorage y expulsa a /login.
  useEffect(() => {
    let cancelled = false

    // Sin rastro de sesión no se consulta al backend.
    if (!hasSessionHint()) {
      setReady(true)
      return
    }

    authService.getMe<User>()
      .then((u) => {
        if (cancelled || sessionResolved.current) return
        setUser(u)
        storeMinimalUser(u)
        setSentryUser(u)
      })
      .catch(() => {
        if (cancelled || sessionResolved.current) return
        setUser(null)
        clearStoredUser()
        setSentryUser(null)
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(
    () =>
      onAuthMessage((message) => {
        if (message.type === 'logout') {
          sessionResolved.current = true
          setUser(null)
          setReady(true)
          clearStoredUser()
          setSentryUser(null)
          navigate('/login')
        }
      }),
    [navigate],
  )

  useEffect(() => {
    const handler = () => {
      setUser((current) => (current ? { ...current, eula_pending: true } : current))
    }
    window.addEventListener('consent-required', handler)
    return () => window.removeEventListener('consent-required', handler)
  }, [])

  const login = useCallback(
    async (email: string, password: string, turnstileToken?: string) => {
      await authService.login({ username: email, password }, turnstileToken)
      sessionResolved.current = true

      let u: User | null
      try {
        u = await authService.getMe<User>()
      } catch {
        throw new Error('No se pudo obtener la información del usuario')
      }

      if (u) {
        storeMinimalUser(u)
      }
      setUser(u)
      setReady(true)
      setSentryUser(u)

      if (!u) {
        navigate('/login')
        return
      }

      const role = u.role
      if (role === 'superuser' || role === 'admin') {
        navigate('/dashboard')
      } else if (role === 'teacher') {
        navigate('/courses')
      } else {
        let hasCourses = false
        try {
          const enrollments = await enrollmentService.list({ limit: 1 })
          hasCourses = enrollments.length > 0
        } catch {
          // sin confirmación de inscripciones se asume que no tiene cursos
        }
        navigate(hasCourses ? '/courses' : '/catalog')
      }
    },
    [navigate],
  )

  const register = useCallback(
    async (data: {
      email: string
      password: string
      name: string
      first_last_name?: string
      second_last_name?: string | null
      identity_type?: string
      identity_number: string
      phone_number: string
      birth_date: string
      accepted_terms: boolean
      turnstile_token?: string
    }) => {
      await authService.register(data)
      sessionResolved.current = true

      const u = await authService.getMe<User>()
      if (u) storeMinimalUser(u)
      setUser(u)
      setReady(true)
      setSentryUser(u)
      navigate('/catalog')
    },
    [navigate],
  )

  const acceptEula = useCallback(async () => {
    const result = await authService.acceptEula()
    setUser((current) =>
      current
        ? {
            ...current,
            eula_pending: false,
            eula_version: result.version,
            eula_accepted_at: result.accepted_at,
          }
        : current,
    )
  }, [])

  const logout = useCallback(async () => {
    sessionResolved.current = true
    try {
      await authService.logout()
    } catch {
      // ignora errores de logout, igual limpiamos sesión local
    }
    clearStoredUser()
    setUser(null)
    setSentryUser(null)
    broadcastLogout()
    navigate('/login')
  }, [navigate])

  return (
    <AuthContext.Provider value={{ user, ready, isAuthenticated: ready && !!user, login, register, acceptEula, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}

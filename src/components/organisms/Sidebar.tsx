import { Users, GraduationCap, Award, LayoutDashboard, FileCheck, ClipboardList, BookOpen, LogOut, X, BarChart3, User, Settings, Activity, Building2, type LucideIcon } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { usePlatform } from '../../hooks/usePlatform'
import { config } from '../../config'
import NotificationsBell from './NotificationsBell'
import type { UserRole } from '../../types'

interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  roles: UserRole[]
}

const navItems: NavItem[] = [
  { label: 'Perfil', path: '/profile', icon: User, roles: ['student'] },
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['superuser', 'admin', 'teacher'] },
  { label: 'Usuarios', path: '/users', icon: Users, roles: ['superuser', 'admin'] },
  { label: 'Cursos', path: '/courses', icon: GraduationCap, roles: ['superuser', 'admin', 'teacher', 'student'] },
  { label: 'Certificados', path: '/certificates', icon: Award, roles: ['superuser', 'admin', 'teacher', 'student'] },
  { label: 'Progreso', path: '/progress', icon: BarChart3, roles: ['superuser', 'admin', 'teacher', 'student'] },
  { label: 'Tipos de Certificado', path: '/certificate-types', icon: FileCheck, roles: ['superuser', 'admin'] },
  { label: 'Auditoría', path: '/audit', icon: ClipboardList, roles: ['superuser', 'admin'] },
  { label: 'Monitoreo', path: '/monitoring', icon: Activity, roles: ['superuser'] },
  { label: 'Organizaciones', path: '/admin/tenants', icon: Building2, roles: ['superuser'] },
  { label: 'Manual', path: '/manual', icon: BookOpen, roles: ['superuser', 'admin'] },
  { label: 'Configuración', path: '/configuration', icon: Settings, roles: ['superuser', 'admin'] },
]

interface SidebarProps {
  mobileOpen: boolean
  onClose: () => void
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const { logoUrl, logoDarkUrl, logoSurface, logoIsDark } = usePlatform()
  const navigate = useNavigate()

  const logoSrc = logoDarkUrl ?? logoUrl ?? '/app_logo_negativo.png'
  const needsLightPill = !logoDarkUrl && (logoSurface === 'light' || (logoSurface === 'auto' && logoIsDark))

  const filtered = navItems.filter((item) => {
    if (!user) return false
    if (!item.roles.includes(user.role)) return false
    if (config.hideCoursesForAdmin && user.role === 'admin' && item.path === '/courses') return false
    return true
  })

  const sidebarContent = (
    <>
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-4">
        <Link
          to="/home"
          onClick={onClose}
          aria-label="Ir al inicio"
          className={`flex h-14 items-center rounded-xl px-3 ${needsLightPill ? 'bg-white shadow-sm' : ''}`}
        >
          <img src={logoSrc} alt="Logo" className="h-10 w-auto max-w-full object-contain" />
        </Link>
        <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-4">
        {filtered.map((item) => {
          const active = pathname === item.path || pathname.startsWith(item.path + '/')
          const Icon = item.icon
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-white/10 text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-emerald-400" />
              )}
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="shrink-0 border-t border-white/10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <NotificationsBell />
        <Link to="/profile" className="mb-3 flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-sm font-medium text-white">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user?.name || 'Usuario'}</p>
            <p className="truncate text-xs capitalize text-slate-400">{user?.role}</p>
          </div>
        </Link>
        <button
          onClick={() => { logout(); navigate('/login') }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white transition-colors"
        >
          <LogOut className="h-5 w-5" />
          Cerrar sesión
        </button>
      </div>
    </>
  )

  return (
    <>
      <aside className="hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900 lg:flex">
        {sidebarContent}
      </aside>

      {/* 100dvh evita que la barra de direcciones móvil tape el footer (logout). */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh max-h-dvh w-64 flex-col overflow-hidden border-r border-slate-800 bg-slate-900 transition-transform duration-200 lg:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {sidebarContent}
      </aside>
    </>
  )
}

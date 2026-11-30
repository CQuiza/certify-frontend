import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { config } from './config'
import HomePage from './pages/HomePage'
import CatalogPage from './pages/CatalogPage'
import SearchPage from './pages/SearchPage'
import FaqPage from './pages/FaqPage'
import PricingPage from './pages/PricingPage'
import PoliticsPage from './pages/PoliticsPage'
import PitchPage from './pages/PitchPage'
import { isRootDomain } from './lib/domain'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import CartPage from './pages/CartPage'
import PaymentResultPage from './pages/PaymentResultPage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'
import UserCertificatesPanel from './pages/UserCertificatesPanel'
import CertificatesPage from './pages/CertificatesPage'
import CoursesPage from './pages/CoursesPage'
import CertificateTypesPage from './pages/CertificateTypesPage'
import CertificateAuditPage from './pages/CertificateAuditPage'
import ManualPage from './pages/ManualPage'
import CourseDetailPage from './pages/CourseDetailPage'
import LessonViewPage from './pages/LessonViewPage'
import ProgressPage from './pages/ProgressPage'
import ProfilePage from './pages/ProfilePage'
import ConfigurationPage from './pages/ConfigurationPage'
import MonitoringPage from './pages/MonitoringPage'
import TenantsPage from './pages/TenantsPage'
import ReportsPage from './pages/ReportsPage'
import DashboardLayout from './components/organisms/DashboardLayout'
import ConsentGate from './components/organisms/ConsentGate'
import type { ReactNode } from 'react'
import type { UserRole } from './types'

function SessionSplash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div
        className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-600"
        role="status"
        aria-label="Cargando sesión"
      />
    </div>
  )
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, ready } = useAuth()
  // Mientras se resuelve la cookie de sesión no se debe expulsar a /login.
  if (!ready) return <SessionSplash />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RootDomainOnly({ children }: { children: ReactNode }) {
  if (!isRootDomain()) return <Navigate to="/" replace />
  return <>{children}</>
}

function RoleGuard({ children, roles }: { children: ReactNode; roles: UserRole[] }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) {
    return <Navigate to={user.role === 'student' ? '/courses' : '/dashboard'} replace />
  }
  return <>{children}</>
}

const coursesRoles: UserRole[] = config.hideCoursesForAdmin
  ? ['superuser', 'teacher', 'student']
  : ['superuser', 'admin', 'teacher', 'student']

export default function AppRouter() {
  const { isAuthenticated, ready, user } = useAuth()
  const authenticatedHome = user?.role === 'student' ? '/courses' : '/dashboard'

  return (
    <>
      <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/home" element={<HomePage />} />
      <Route
        path="/pricing"
        element={
          <RootDomainOnly>
            <PricingPage />
          </RootDomainOnly>
        }
      />
      <Route path="/catalog" element={<CatalogPage />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/politics" element={<PoliticsPage />} />
      <Route path="/pitch" element={<PitchPage />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/payments/order/:orderId" element={<PaymentResultPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route
        path="/login"
        element={
          !ready ? (
            <SessionSplash />
          ) : isAuthenticated ? (
            <Navigate to={authenticatedHome} replace />
          ) : (
            <LoginPage />
          )
        }
      />
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<RoleGuard roles={['superuser', 'admin', 'teacher']}><DashboardPage /></RoleGuard>} />
        <Route path="/users" element={<RoleGuard roles={['superuser', 'admin']}><UsersPage /></RoleGuard>} />
        <Route path="/users/:userId/certificates" element={<RoleGuard roles={['superuser', 'admin']}><UserCertificatesPanel /></RoleGuard>} />
        <Route path="/certificates" element={<RoleGuard roles={['superuser', 'admin', 'teacher', 'student']}><CertificatesPage /></RoleGuard>} />
        <Route path="/courses" element={<RoleGuard roles={coursesRoles}><CoursesPage /></RoleGuard>} />
        <Route path="/courses/:courseId" element={<RoleGuard roles={coursesRoles}><CourseDetailPage /></RoleGuard>} />
        <Route path="/courses/:courseId/lessons/:lessonId" element={<RoleGuard roles={coursesRoles}><LessonViewPage /></RoleGuard>} />
        <Route path="/certificate-types" element={<RoleGuard roles={['superuser', 'admin']}><CertificateTypesPage /></RoleGuard>} />
        <Route path="/audit" element={<RoleGuard roles={['superuser', 'admin']}><CertificateAuditPage /></RoleGuard>} />
        <Route path="/monitoring" element={<RoleGuard roles={['superuser']}><MonitoringPage /></RoleGuard>} />
        <Route path="/admin/tenants" element={<RoleGuard roles={['superuser']}><TenantsPage /></RoleGuard>} />
        <Route path="/reports" element={<RoleGuard roles={['superuser', 'admin']}><ReportsPage /></RoleGuard>} />
        <Route path="/manual" element={<RoleGuard roles={['superuser', 'admin']}><ManualPage /></RoleGuard>} />
        <Route path="/progress" element={<RoleGuard roles={['superuser', 'admin', 'teacher', 'student']}><ProgressPage /></RoleGuard>} />
        <Route path="/profile" element={<RoleGuard roles={['student']}><ProfilePage /></RoleGuard>} />
        <Route path="/configuration" element={<RoleGuard roles={['superuser', 'admin']}><ConfigurationPage /></RoleGuard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
      <ConsentGate />
    </>
  )
}

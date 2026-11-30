import { useState } from 'react'
import { FileText, Building2, Mail, CreditCard } from 'lucide-react'
import PageHeader from '../components/molecules/PageHeader'
import Skeleton from '../components/atoms/Skeleton'
import ErrorState from '../components/atoms/ErrorState'
import SectionLockBanner from '../components/molecules/SectionLockBanner'
import CertificateConfiguration from '../components/organisms/configuration/CertificateConfiguration'
import OrganizationConfiguration from '../components/organisms/configuration/OrganizationConfiguration'
import EmailConfiguration from '../components/organisms/configuration/EmailConfiguration'
import PaymentsConfiguration from '../components/organisms/configuration/PaymentsConfiguration'
import { useAuth } from '../context/AuthContext'
import { useConfigurationPermissions } from '../hooks/useConfiguration'

type ConfigTabId = 'certificate' | 'organization' | 'email' | 'payments'

const allTabs: { id: ConfigTabId; label: string; icon: typeof FileText }[] = [
  { id: 'certificate', label: 'Certificado', icon: FileText },
  { id: 'organization', label: 'Organización', icon: Building2 },
  { id: 'email', label: 'Correo', icon: Mail },
  { id: 'payments', label: 'Pagos', icon: CreditCard },
]

const adminTabs = allTabs.filter(
  (tab) => tab.id === 'organization' || tab.id === 'payments',
)

export default function ConfigurationPage() {
  const { user } = useAuth()
  const isSuperuser = user?.role === 'superuser'
  const permissions = useConfigurationPermissions()
  // Al volver del OAuth de Mercado Pago (?mp=connected|error) se abre Pagos.
  const [tab, setTab] = useState<ConfigTabId>(() =>
    new URLSearchParams(window.location.search).get('mp')
      ? 'payments'
      : isSuperuser
        ? 'certificate'
        : 'organization',
  )

  const tabs = isSuperuser ? allTabs : adminTabs
  const loading = !isSuperuser && permissions.isLoading
  const error = !isSuperuser && permissions.isError

  function permissionFor(section: 'organization' | 'payments') {
    if (isSuperuser) return { editable: true, expires_at: null }
    return permissions.data?.sections[section] ?? { editable: false, expires_at: null }
  }

  return (
    <div className="p-6 lg:p-8">
      <PageHeader title="Configuración" subtitle="Personalización de la plataforma" />

      <div className="mb-6 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
        {tabs.map((t) => {
          const active = tab === t.id
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton count={4} className="h-16 w-full" />
        </div>
      ) : error ? (
        <ErrorState message="No se pudo cargar la configuración." />
      ) : (
        <>
          {tab === 'certificate' && isSuperuser && <CertificateConfiguration />}
          {tab === 'organization' && (
            <>
              {!isSuperuser && (
                <SectionLockBanner
                  sectionLabel="Organización"
                  editable={permissionFor('organization').editable}
                  expiresAt={permissionFor('organization').expires_at}
                />
              )}
              <OrganizationConfiguration
                readOnly={!permissionFor('organization').editable}
              />
            </>
          )}
          {tab === 'email' && isSuperuser && <EmailConfiguration />}
          {tab === 'payments' && (
            <>
              {!isSuperuser && (
                <SectionLockBanner
                  sectionLabel="Pagos"
                  editable={permissionFor('payments').editable}
                  expiresAt={permissionFor('payments').expires_at}
                />
              )}
              <PaymentsConfiguration
                readOnly={!permissionFor('payments').editable}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}

import { useState } from 'react'
import { toast } from 'sonner'
import Modal from '../molecules/Modal'
import Button from '../atoms/Button'
import Input from '../atoms/Input'
import Badge from '../atoms/Badge'
import Skeleton from '../atoms/Skeleton'
import {
  useConfigGrants,
  useCreateConfigGrant,
  useRevokeConfigGrant,
} from '../../hooks/useTenants'
import { formatDate } from '../../lib/dates'
import { getErrorMessage } from '../../lib/error'
import type { TenantConfigGrant } from '../../types/tenant'

const SECTIONS: { id: 'organization' | 'payments'; label: string }[] = [
  { id: 'organization', label: 'Organización' },
  { id: 'payments', label: 'Pagos' },
]

interface Props {
  tenant: { id: number; name: string; slug: string } | null
  open: boolean
  onClose: () => void
}

export default function TenantConfigGrantsModal({ tenant, open, onClose }: Props) {
  const tenantId = tenant?.id ?? null
  const { data: grants, isLoading } = useConfigGrants(open ? tenantId : null)
  const create = useCreateConfigGrant(tenantId)
  const revoke = useRevokeConfigGrant(tenantId)

  const [hours, setHours] = useState<Record<string, number>>({
    organization: 24,
    payments: 24,
  })
  const [notes, setNotes] = useState<Record<string, string>>({
    organization: '',
    payments: '',
  })

  const rows = grants ?? []
  const activeFor = (section: string) =>
    rows.find((grant) => grant.section === section && grant.active)

  async function handleGrant(section: 'organization' | 'payments') {
    try {
      await create.mutateAsync({
        section,
        hours: Math.min(720, Math.max(1, Number(hours[section]) || 24)),
        note: notes[section].trim() || null,
      })
      toast.success('Edición habilitada temporalmente')
      setNotes((current) => ({ ...current, [section]: '' }))
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  async function handleRevoke(grant: TenantConfigGrant) {
    try {
      await revoke.mutateAsync(grant.id)
      toast.success('Edición bloqueada')
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Configuración — ${tenant?.name ?? ''}`}
    >
      <div className="space-y-5">
        <p className="text-sm text-slate-500">
          Soporte habilita temporalmente cada sección. Verifica con el propietario
          de la organización antes de aprobar; al vencer, la edición se bloquea
          automáticamente.
        </p>

        {isLoading ? (
          <Skeleton count={3} className="h-24 w-full" />
        ) : (
          <div className="space-y-4">
            {SECTIONS.map(({ id, label }) => {
              const active = activeFor(id)
              return (
                <div key={id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-slate-900">{label}</p>
                    <Badge variant={active ? 'success' : 'warning'}>
                      {active ? 'Habilitada' : 'Bloqueada'}
                    </Badge>
                  </div>

                  {active ? (
                    <div className="mt-2 space-y-2 text-sm text-slate-600">
                      <p>
                        Habilitada hasta{' '}
                        <strong>
                          {formatDate(active.expires_at, { withTime: true })}
                        </strong>
                      </p>
                      {active.note && (
                        <p className="text-xs text-slate-500">Nota: {active.note}</p>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRevoke(active)}
                        loading={revoke.isPending}
                      >
                        Bloquear ahora
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          label="Horas de edición"
                          type="number"
                          min={1}
                          max={720}
                          value={String(hours[id] ?? 24)}
                          onChange={(e) =>
                            setHours((current) => ({
                              ...current,
                              [id]: Number(e.target.value),
                            }))
                          }
                        />
                        <Input
                          label="Nota de verificación"
                          value={notes[id] ?? ''}
                          onChange={(e) =>
                            setNotes((current) => ({
                              ...current,
                              [id]: e.target.value,
                            }))
                          }
                          placeholder="Ej. verificado por llamada con el dueño"
                        />
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleGrant(id)}
                        loading={create.isPending}
                      >
                        Habilitar {label}
                      </Button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
            Historial
          </p>
          {rows.length === 0 ? (
            <p className="text-sm text-slate-500">Sin registros.</p>
          ) : (
            <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
              {rows.slice(0, 12).map((grant) => (
                <li
                  key={grant.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2"
                >
                  <span className="text-slate-700">
                    {SECTIONS.find((s) => s.id === grant.section)?.label ??
                      grant.section}
                  </span>
                  <span className="text-xs text-slate-500">
                    {grant.revoked_at
                      ? `revocado ${formatDate(grant.revoked_at, { withTime: true })}`
                      : `hasta ${formatDate(grant.expires_at, { withTime: true })}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  )
}

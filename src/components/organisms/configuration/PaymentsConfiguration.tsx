import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  useDisconnectMercadoPagoOAuth,
  usePaymentsSettings,
  useStartMercadoPagoOAuth,
  useUpdatePaymentsSettings,
} from '../../../hooks/useConfiguration'
import Card from '../../molecules/Card'
import Button from '../../atoms/Button'
import Skeleton from '../../atoms/Skeleton'
import ErrorState from '../../atoms/ErrorState'
import { CheckCircle2, CreditCard, ExternalLink, Info, Link2Off, Unplug } from 'lucide-react'
import { getErrorMessage } from '../../../lib/error'
import type { PaymentsSettings } from '../../../types/configuration'

export default function PaymentsConfiguration({ readOnly = false }: { readOnly?: boolean }) {
  const { data, isLoading, isError } = usePaymentsSettings()
  const queryClient = useQueryClient()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const result = params.get('mp')
    if (!result) return

    if (result === 'connected') {
      toast.success('Mercado Pago conectado correctamente')
      queryClient.invalidateQueries({ queryKey: ['configuration', 'payments'] })
    } else if (result === 'cancelled') {
      toast.info('Conexión con Mercado Pago cancelada')
    } else {
      toast.error('No se pudo conectar Mercado Pago. Revisa la configuración de la app.')
    }

    params.delete('mp')
    const qs = params.toString()
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${qs ? `?${qs}` : ''}`,
    )
  }, [queryClient])

  if (isLoading) {
    return (
      <Card>
        <Skeleton count={3} className="h-16 w-full" />
      </Card>
    )
  }

  if (isError || !data) {
    return <ErrorState message="No se pudo cargar la configuración de ventas." />
  }

  return (
    <PaymentsForm
      key={`${data.is_default_tenant}|${data.connected}|${data.seller_user_id ?? ''}`}
      initial={data}
      readOnly={readOnly}
    />
  )
}

function PaymentsForm({ initial, readOnly = false }: { initial: PaymentsSettings; readOnly?: boolean }) {
  const update = useUpdatePaymentsSettings()
  const startOAuth = useStartMercadoPagoOAuth()
  const disconnect = useDisconnectMercadoPagoOAuth()
  const [enabled, setEnabled] = useState(initial.mercadopago_enabled)

  async function handleSave() {
    try {
      await update.mutateAsync({ mercadopago_enabled: enabled })
      toast.success('Configuración de pagos guardada')
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  async function handleConnect() {
    try {
      await startOAuth.mutateAsync()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  async function handleDisconnect() {
    if (!window.confirm('¿Desconectar la cuenta de Mercado Pago de esta organización?')) return
    try {
      await disconnect.mutateAsync()
      toast.success('Mercado Pago desconectado')
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  return (
    <Card>
      <div className="mb-4 flex items-center gap-2">
        <CreditCard className="h-5 w-5 text-emerald-600" />
        <h2 className="text-lg font-semibold text-slate-900">Ventas — Mercado Pago</h2>
      </div>

      <fieldset disabled={readOnly} className="space-y-4">
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-sm text-slate-700">Vender cursos con Mercado Pago</span>
        </label>

        {initial.is_default_tenant ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <p className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                Esta es la organización de la plataforma. Todas las ventas se abonan a la
                cuenta de Mercado Pago de la plataforma; no requiere conexión.
              </span>
            </p>
          </div>
        ) : initial.connected ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <p className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4" />
              Mercado Pago conectado
            </p>
            <p className="mt-1 text-emerald-700">
              Vendedor: <strong>{initial.seller_user_id ?? '—'}</strong>
              {initial.live_mode === false && ' · modo pruebas'}
              {initial.live_mode === true && ' · producción'}
            </p>
            <div className="mt-3">
              <Button variant="secondary" size="sm" onClick={handleDisconnect} loading={disconnect.isPending}>
                <Unplug className="h-4 w-4" />
                Desconectar
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <p className="flex items-center gap-2 font-medium">
              <Link2Off className="h-4 w-4" />
              Esta organización aún no ha conectado Mercado Pago
            </p>
            <p className="mt-1 text-amber-700">
              Conecta la cuenta para que las ventas se abonen directamente a la organización.
            </p>
            {!initial.oauth_configured && (
              <p className="mt-2 text-xs text-amber-700">
                El OAuth de Mercado Pago no está configurado en el servidor
                (<code>MERCADOPAGO_CLIENT_ID</code> / <code>MERCADOPAGO_CLIENT_SECRET</code>).
              </p>
            )}
            <div className="mt-3">
              <Button
                size="sm"
                onClick={handleConnect}
                loading={startOAuth.isPending}
                disabled={!initial.oauth_configured}
              >
                <ExternalLink className="h-4 w-4" />
                Conectar Mercado Pago
              </Button>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <p className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <span>
              Comisión de la plataforma: <strong>{initial.commission_percent}%</strong> +{' '}
              <strong>{initial.commission_fixed}</strong> {initial.currency} por venta.
              {initial.is_default_tenant
                ? ' En esta organización la plataforma recibe el 100%.'
                : ' Se retiene en cada pago y el resto se abona a la cuenta de la organización.'}
            </span>
          </p>
        </div>

        <Button onClick={handleSave} loading={update.isPending}>
          Guardar configuración de pagos
        </Button>
      </fieldset>
    </Card>
  )
}

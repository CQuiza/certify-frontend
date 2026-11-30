import { Lock, MessageCircle, ShieldCheck } from 'lucide-react'
import { config } from '../../config'
import { formatDate } from '../../lib/dates'
import { waLink } from '../../types/course'

interface Props {
  sectionLabel: string
  editable: boolean
  expiresAt: string | null
}

export default function SectionLockBanner({ sectionLabel, editable, expiresAt }: Props) {
  if (editable) {
    return (
      <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <p className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            Edición de <strong>{sectionLabel}</strong> habilitada por soporte
            {expiresAt ? (
              <>
                {' '}hasta <strong>{formatDate(expiresAt, { withTime: true })}</strong>
              </>
            ) : null}
            . Después se bloqueará automáticamente.
          </span>
        </p>
      </div>
    )
  }

  const message = `Hola, necesito editar ${sectionLabel} de mi organización.`
  return (
    <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <p className="flex items-center gap-2 font-medium">
        <Lock className="h-4 w-4" />
        Edición de {sectionLabel} bloqueada
      </p>
      <p className="mt-1 text-amber-700">
        Soporte debe habilitarla temporalmente y verificar con el propietario de la
        organización.
      </p>
      <a
        href={waLink(config.contactPhone, message)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-300 hover:bg-amber-100 transition-colors"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        Solicitar a soporte
      </a>
    </div>
  )
}

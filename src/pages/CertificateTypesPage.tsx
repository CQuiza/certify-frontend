import { useState, useMemo } from 'react'
import { useCertificateTypes, useCreateCertificateType, useUpdateCertificateType } from '../hooks/useCertificateTypes'
import { toast } from 'sonner'
import Card from '../components/molecules/Card'
import DataTable from '../components/molecules/DataTable'
import SearchBar from '../components/molecules/SearchBar'
import Pagination from '../components/molecules/Pagination'
import Modal from '../components/molecules/Modal'
import PageHeader from '../components/molecules/PageHeader'
import Button from '../components/atoms/Button'
import Badge from '../components/atoms/Badge'
import Input from '../components/atoms/Input'
import Skeleton from '../components/atoms/Skeleton'
import ErrorState from '../components/atoms/ErrorState'
import { Plus, Pencil } from 'lucide-react'
import { getErrorMessage } from '../lib/error'
import type { CertificateType } from '../types'
import { CertificateTypeKind, ValidityUnit } from '../types'

const PAGE_SIZE = 10

interface FormData {
  name: string
  reference: string
  type: string
  hours: number
  validity_type: string
  validity_value: number
}

const emptyForm: FormData = { name: '', reference: '', type: 'basic', hours: 0, validity_type: 'years', validity_value: 1 }

function normalizeText(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export default function CertificateTypesPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CertificateType | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)

  const { data: types, isLoading, isError } = useCertificateTypes({ limit: 2000 })
  const createMutation = useCreateCertificateType()
  const updateMutation = useUpdateCertificateType(editing?.id ?? 0)

  const filtered = useMemo(() => {
    if (!types) return []
    const q = normalizeText(search)
    return types.filter((t) => normalizeText(t.name).includes(q) || normalizeText(t.type ?? '').includes(q))
  }, [types, search])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const pageData = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(t: CertificateType) {
    setEditing(t)
    setForm({
      name: t.name,
      reference: t.reference || '',
      type: t.type,
      hours: t.hours,
      validity_type: t.validity_type,
      validity_value: t.validity_value,
    })
    setModalOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          name: form.name,
          reference: form.reference || null,
          type: form.type as CertificateType['type'],
          hours: form.hours,
          validity_type: form.validity_type as CertificateType['validity_type'],
          validity_value: form.validity_value,
        })
        toast.success('Tipo actualizado correctamente')
      } else {
        await createMutation.mutateAsync({
          name: form.name,
          reference: form.reference || null,
          type: form.type as CertificateType['type'],
          hours: form.hours,
          validity_type: form.validity_type as CertificateType['validity_type'],
          validity_value: form.validity_value,
        })
        toast.success('Tipo creado correctamente')
      }
      setModalOpen(false)
      setEditing(null)
      setForm(emptyForm)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const columns = [
    { key: 'name', header: 'Nombre' },
    { key: 'type', header: 'Tipo', render: (t: CertificateType) => <Badge variant="info">{t.type}</Badge> },
    { key: 'hours', header: 'Horas' },
    { key: 'validity_type', header: 'Vigencia', render: (t: CertificateType) => `${t.validity_value} ${t.validity_type}` },
    { key: 'reference', header: 'Referencia' },
    { key: 'actions' as string, header: 'Acciones', render: (t: CertificateType) => (
      <div className="flex gap-2">
        <button onClick={(e) => { e.stopPropagation(); openEdit(t) }} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-600 transition-colors">
          <Pencil className="h-4 w-4" />
        </button>
      </div>
    )},
  ]

  return (
    <div className="p-6 lg:p-8">
      <PageHeader
        title="Tipos de Certificado"
        subtitle="Gestiona los tipos de certificado disponibles"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nuevo tipo
          </Button>
        }
      />

      <Card padding={false}>
        <div className="border-b border-slate-200 px-4 py-3">
          <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Buscar tipo..." />
        </div>
        {isError ? (
          <ErrorState className="m-4" />
        ) : isLoading ? (
          <div className="space-y-4 p-6"><Skeleton count={5} className="h-10 w-full" /></div>
        ) : (
          <>
            <DataTable columns={columns} data={pageData} />
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar tipo de certificado' : 'Nuevo tipo de certificado'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Referencia (opcional)" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Tipo</label>
            <select value={form.type} onChange={(e) => {
              const t = e.target.value
              const defaults: Record<string, Partial<FormData>> = { basic: { hours: 45, validity_value: 1 }, advanced: { hours: 70, validity_value: 2 }, diploma: { hours: 150, validity_value: 3 } }
              setForm((prev) => editing ? { ...prev, type: t } : { ...prev, type: t, ...defaults[t] })
            }} className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" required>
              {Object.values(CertificateTypeKind).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <Input label="Horas" type="number" min={0} value={form.hours} onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })} required />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Unidad de vigencia</label>
              <select value={form.validity_type} onChange={(e) => setForm({ ...form, validity_type: e.target.value })} className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" required>
                {Object.values(ValidityUnit).map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <Input label="Valor" type="number" min={1} value={form.validity_value} onChange={(e) => setForm({ ...form, validity_value: Number(e.target.value) })} required />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
              {editing ? 'Guardar cambios' : 'Crear tipo'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
